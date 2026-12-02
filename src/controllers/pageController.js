const { Product, WarehouseItem, Shipment } = require('../models');

async function home(req, res) {
    const products = await Product.findAll({ limit: 6, order: [['id', 'ASC']] });
    res.render('pages/home', {
        title: 'ASTERION PERIPHERALS | Warehouse & Express',
        products
    });
}

async function catalog(req, res) {
    const products = await Product.findAll({ order: [['category', 'ASC'], ['name', 'ASC']] });
    res.render('pages/colecao', {
        title: 'Catálogo & Estoque',
        products
    });
}

async function account(req, res) {
    const [products, warehouseItems, shipments] = await Promise.all([
        Product.findAll({ order: [['name', 'ASC']] }),
        WarehouseItem.findAll({
            where: { userId: req.user.id },
            order: [['createdAt', 'DESC']]
        }),
        Shipment.findAll({
            where: { userId: req.user.id },
            include: [{ model: WarehouseItem, as: 'items' }],
            order: [['createdAt', 'DESC']]
        })
    ]);

    const itemsInWarehouse = warehouseItems.filter(i => i.status === 'No Armazém');
    const totalWeightGrams = itemsInWarehouse.reduce((acc, item) => acc + item.weightGrams, 0);

    res.render('pages/conta', {
        title: 'Meu Armazém & Envios',
        user: req.user,
        products,
        warehouseItems,
        itemsInWarehouse,
        totalWeightGrams,
        shipments,
        msg: req.query.msg || null,
        error: req.query.error || null
    });
}

// Adicionar produto do catálogo ao armazém do cliente
async function orderCatalogProduct(req, res) {
    try {
        const product = await Product.findByPk(req.body.productId);
        if (!product || product.stock < 1) {
            return res.redirect('/conta?error=Produto+indisponivel+no+estoque.');
        }

        await WarehouseItem.create({
            userId: req.user.id,
            productId: product.id,
            itemName: product.name,
            pricePaid: product.price,
            weightGrams: product.weightGrams,
            qcNotes: 'Conferido no estoque oficial ASTERION. Pronto para despacho.',
            status: 'No Armazém'
        });

        await product.decrement('stock', { by: 1 });
        return res.redirect('/conta?msg=Periferico+adicionado+ao+seu+armazem!');
    } catch (error) {
        console.error(error);
        return res.redirect('/conta?error=Erro+ao+processar+pedido.');
    }
}

// Importar por link externo (estilo CSSBuy)
async function orderCustomLink(req, res) {
    try {
        const { itemName, sourceUrl, pricePaid, weightGrams } = req.body;

        if (!itemName || itemName.trim().length < 2) {
            return res.redirect('/conta?error=Informe+o+nome+do+periferico+ou+peca.');
        }

        await WarehouseItem.create({
            userId: req.user.id,
            itemName: itemName.trim(),
            sourceUrl: sourceUrl ? sourceUrl.trim() : null,
            pricePaid: parseFloat(pricePaid) || 0,
            weightGrams: Math.max(50, parseInt(weightGrams, 10) || 400),
            qcNotes: 'Recebido via redirecionamento. Inspeção visual (QC) aprovada.',
            status: 'No Armazém'
        });

        return res.redirect('/conta?msg=Item+importado+registrado+no+seu+armazem!');
    } catch (error) {
        console.error(error);
        return res.redirect('/conta?error=Erro+ao+registrar+importacao.');
    }
}

// Consolidar itens do armazém e despachar (estilo Sedex)
async function createShipment(req, res) {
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

        // Cálculo de frete baseado no peso (ex: base + R$ 0,03/g no Express ou R$ 0,015/g no Standard)
        const baseRate = isExpress ? 24.90 : 14.90;
        const perGramRate = isExpress ? 0.03 : 0.015;
        const shippingCost = (baseRate + totalWeightGrams * perGramRate).toFixed(2);

        const randomDigits = Math.floor(100000 + Math.random() * 900000);
        const trackingCode = `AST-${randomDigits}-BR`;

        const shipment = await Shipment.create({
            userId: req.user.id,
            trackingCode,
            serviceType: isExpress ? 'ASTERION Express (Sedex)' : 'ASTERION Standard (PAC)',
            totalWeightGrams,
            shippingCost,
            destinationAddress: destinationAddress.trim(),
            status: 'Preparando Pacote'
        });

        await WarehouseItem.update(
            { status: 'Despachado', shipmentId: shipment.id },
            { where: { id: items.map(i => i.id) } }
        );

        return res.redirect(`/conta?msg=Pacote+despachado!+Codigo+de+rastreio:+${trackingCode}`);
    } catch (error) {
        console.error(error);
        return res.redirect('/conta?error=Erro+ao+gerar+envio.');
    }
}

// Página pública de rastreamento (estilo Sedex)
async function tracking(req, res) {
    const code = (req.query.code || '').trim().toUpperCase();
    let shipment = null;
    let notFound = false;

    if (code) {
        shipment = await Shipment.findOne({
            where: { trackingCode: code },
            include: [{ model: WarehouseItem, as: 'items' }]
        });
        if (!shipment) notFound = true;
    }

    res.render('pages/rastreio', {
        title: 'Rastrear Encomenda',
        code,
        shipment,
        notFound
    });
}

function register(req, res) {
    res.render('pages/cadastro', {
        title: 'Criar conta',
        error: null,
        values: { name: '', email: '' }
    });
}

function login(req, res) {
    const registered = req.query.registered === '1';
    res.render('pages/login', {
        title: 'Entrar',
        error: null,
        registered,
        values: { email: '' }
    });
}

// ================= PAINEL ADMINISTRATIVO =================
async function adminDashboard(req, res) {
    const [products, shipments, users] = await Promise.all([
        Product.findAll({ order: [['id', 'DESC']] }),
        Shipment.findAll({
            include: [
                { model: WarehouseItem, as: 'items' }
            ],
            order: [['createdAt', 'DESC']]
        }),
        require('../models').User.findAll({ order: [['createdAt', 'DESC']] })
    ]);

    res.render('pages/admin', {
        title: 'Painel Admin | ASTERION',
        user: req.user,
        products,
        shipments,
        users,
        msg: req.query.msg || null,
        error: req.query.error || null
    });
}

async function adminCreateProduct(req, res) {
    try {
        const { name, category, price, weightGrams, stock, description } = req.body;
        if (!name || !price) {
            return res.redirect('/admin?error=Preencha+nome+e+preco+do+produto.');
        }

        await Product.create({
            name: name.trim(),
            category: category || 'Periféricos',
            price: parseFloat(price),
            weightGrams: parseInt(weightGrams, 10) || 400,
            stock: parseInt(stock, 10) || 10,
            description: description ? description.trim() : null
        });

        return res.redirect('/admin?msg=Periferico+cadastrado+no+catalogo!');
    } catch (error) {
        console.error(error);
        return res.redirect('/admin?error=Erro+ao+cadastrar+produto.');
    }
}

async function adminUpdateShipment(req, res) {
    try {
        const { shipmentId, status } = req.body;
        const shipment = await Shipment.findByPk(shipmentId);
        if (!shipment) {
            return res.redirect('/admin?error=Pacote+nao+encontrado.');
        }

        shipment.status = status;
        await shipment.save();

        return res.redirect(`/admin?msg=Status+do+pacote+${shipment.trackingCode}+atualizado+para+${encodeURIComponent(status)}!`);
    } catch (error) {
        console.error(error);
        return res.redirect('/admin?error=Erro+ao+atualizar+rastreio.');
    }
}

async function adminToggleRole(req, res) {
    try {
        const targetUser = await require('../models').User.findByPk(req.body.userId);
        if (!targetUser || targetUser.id === req.user.id) {
            return res.redirect('/admin?error=Operacao+nao+permitida.');
        }
        targetUser.role = targetUser.role === 'admin' ? 'customer' : 'admin';
        await targetUser.save();
        return res.redirect('/admin?msg=Permissao+de+usuario+atualizada!');
    } catch (error) {
        console.error(error);
        return res.redirect('/admin?error=Erro+ao+alterar+permissao.');
    }
}

module.exports = {
    home,
    catalog,
    account,
    orderCatalogProduct,
    orderCustomLink,
    createShipment,
    tracking,
    register,
    login,
    adminDashboard,
    adminCreateProduct,
    adminUpdateShipment,
    adminToggleRole
};