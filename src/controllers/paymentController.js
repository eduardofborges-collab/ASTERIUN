const Stripe = require('stripe');
const { Product, WarehouseItem, Shipment } = require('../models');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// 1. Iniciar Checkout Stripe para comprar item do catálogo
async function checkoutProduct(req, res) {
  try {
    const product = await Product.findByPk(req.body.productId);
    if (!product || product.stock < 1) {
      return res.redirect('/conta?error=Produto+indisponivel+no+estoque.');
    }

    const baseUrl = `${req.protocol}://${req.get('Host')}`;

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: req.user.email,
      line_items: [
        {
          price_data: {
            currency: 'brl',
            product_data: {
              name: product.name,
              description: `Envio para Armazém ASTERION (${product.weightGrams}g)`
            },
            unit_amount: Math.round(Number(product.price) * 100)
          },
          quantity: 1
        }
      ],
      metadata: {
        type: 'catalog_product',
        userId: String(req.user.id),
        productId: String(product.id)
      },
      success_url: `${baseUrl}/pagamento/sucesso?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/conta?error=Pagamento+cancelado+pelo+usuario.`
    });

    return res.redirect(303, session.url);
  } catch (error) {
    console.error('Erro Stripe (Produto):', error.message);
    return res.redirect('/conta?error=Erro+ao+iniciar+pagamento+no+Stripe.');
  }
}

// 2. Iniciar Checkout Stripe para pagar o Frete (Sedex / PAC)
async function checkoutShipment(req, res) {
  try {
    let { itemIds, serviceType, destinationAddress } = req.body;

    if (!itemIds) {
      return res.redirect('/conta?error=Selecione+pelo+menos+1+item+do+armazem+para+enviar.');
    }
    if (!destinationAddress || destinationAddress.trim().length < 8) {
      return res.redirect('/conta?error=Informe+um+endereco+de+entrega+completo+com+CEP.');
    }
    if (!Array.isArray(itemIds)) {
      itemIds = [itemIds];
    }

    const items = await WarehouseItem.findAll({
      where: {
        id: itemIds,
        userId: req.user.id,
        status: 'No Armazém'
      }
    });

    if (items.length === 0) {
      return res.redirect('/conta?error=Nenhum+item+valido+selecionado.');
    }

    const totalWeightGrams = items.reduce((sum, item) => sum + item.weightGrams, 0);
    const isExpress = serviceType === 'ASTERION Express (Sedex)';
    const chosenService = isExpress ? 'ASTERION Express (Sedex)' : 'ASTERION Standard (PAC)';

    const baseRate = isExpress ? 24.90 : 14.90;
    const perGramRate = isExpress ? 0.03 : 0.015;
    const shippingCost = Number((baseRate + totalWeightGrams * perGramRate).toFixed(2));

    const baseUrl = `${req.protocol}://${req.get('Host')}`;

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: req.user.email,
      line_items: [
        {
          price_data: {
            currency: 'brl',
            product_data: {
              name: `Frete ${chosenService}`,
              description: `Consolidação de ${items.length} item(ns) • Peso total: ${totalWeightGrams}g`
            },
            unit_amount: Math.round(shippingCost * 100)
          },
          quantity: 1
        }
      ],
      metadata: {
        type: 'shipment_freight',
        userId: String(req.user.id),
        itemIds: JSON.stringify(items.map(i => i.id)),
        serviceType: chosenService,
        destinationAddress: destinationAddress.trim().slice(0, 250),
        totalWeightGrams: String(totalWeightGrams),
        shippingCost: String(shippingCost)
      },
      success_url: `${baseUrl}/pagamento/sucesso?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/conta?error=Pagamento+do+frete+cancelado.`
    });

    return res.redirect(303, session.url);
  } catch (error) {
    console.error('Erro Stripe (Frete):', error.message);
    return res.redirect('/conta?error=Erro+ao+calcular+pagamento+do+frete.');
  }
}

// 3. Callback de Sucesso: Confirma no Stripe e libera o item ou gera o rastreio
async function paymentSuccess(req, res) {
  try {
    const sessionId = req.query.session_id;
    if (!sessionId) {
      return res.redirect('/conta');
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== 'paid') {
      return res.redirect('/conta?error=Pagamento+ainda+nao+confirmado.');
    }

    const { type, userId } = session.metadata;

    // Caso A: Compra de Periférico do Catálogo
    if (type === 'catalog_product') {
      const alreadyProcessed = await WarehouseItem.findOne({ where: { stripeSessionId: session.id } });
      if (alreadyProcessed) {
        return res.redirect('/conta?msg=Pagamento+ja+processado!+Item+disponivel+no+armazem.');
      }

      const product = await Product.findByPk(session.metadata.productId);
      if (!product) {
        return res.redirect('/conta?error=Produto+nao+encontrado.');
      }

      await WarehouseItem.create({
        userId: Number(userId),
        productId: product.id,
        stripeSessionId: session.id,
        itemName: product.name,
        pricePaid: product.price,
        weightGrams: product.weightGrams,
        qcNotes: 'Pago via Stripe. Conferido no estoque oficial ASTERION.',
        status: 'No Armazém'
      });

      if (product.stock > 0) {
        await product.decrement('stock', { by: 1 });
      }

      return res.redirect('/conta?msg=Pagamento+aprovado!+Periferico+enviado+para+seu+armazem.');
    }

    // Caso B: Pagamento de Frete (Sedex / PAC)
    if (type === 'shipment_freight') {
      const alreadyShipped = await Shipment.findOne({ where: { stripeSessionId: session.id } });
      if (alreadyShipped) {
        return res.redirect(`/conta?msg=Pacote+ja+despachado!+Codigo:+${alreadyShipped.trackingCode}`);
      }

      const itemIds = JSON.parse(session.metadata.itemIds);
      const randomDigits = Math.floor(100000 + Math.random() * 900000);
      const trackingCode = `AST-${randomDigits}-BR`;

      const shipment = await Shipment.create({
        userId: Number(userId),
        stripeSessionId: session.id,
        trackingCode,
        serviceType: session.metadata.serviceType,
        totalWeightGrams: Number(session.metadata.totalWeightGrams),
        shippingCost: Number(session.metadata.shippingCost),
        destinationAddress: session.metadata.destinationAddress,
        status: 'Preparando Pacote'
      });

      await WarehouseItem.update(
        { status: 'Despachado', shipmentId: shipment.id },
        { where: { id: itemIds, userId: Number(userId) } }
      );

      return res.redirect(`/conta?msg=Frete+pago+com+sucesso!+Codigo+de+rastreio:+${trackingCode}`);
    }

    return res.redirect('/conta');
  } catch (error) {
    console.error('Erro ao confirmar pagamento Stripe:', error.message);
    return res.redirect('/conta?error=Erro+ao+validar+pagamento+no+Stripe.');
  }
}

module.exports = {
  checkoutProduct,
  checkoutShipment,
  paymentSuccess
};