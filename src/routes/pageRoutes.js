const router = require('express').Router();

const pages = require('../controllers/pageController');
const payments = require('../controllers/paymentController');
const { authenticate, requireAdmin } = require('../middlewares/authMiddleware');

router.get('/', pages.home);
router.get('/home', pages.home);
router.get('/colecao', pages.catalog);
router.get('/rastreio', pages.tracking);

router.get('/cadastro', pages.register);
router.get('/login', pages.login);

// Painel do Cliente (Armazém & Envios com Stripe Checkout)
router.get('/conta', authenticate, pages.account);
router.post('/conta/comprar-estoque', authenticate, payments.checkoutProduct);
router.post('/conta/importar-link', authenticate, pages.orderCustomLink);
router.post('/conta/enviar-pacote', authenticate, payments.checkoutShipment);
router.get('/pagamento/sucesso', payments.paymentSuccess);

// Painel Administrativo (Estoque & Logística)
router.get('/admin', authenticate, requireAdmin, pages.adminDashboard);
router.post('/admin/produtos', authenticate, requireAdmin, pages.adminCreateProduct);
router.post('/admin/envios/status', authenticate, requireAdmin, pages.adminUpdateShipment);
router.post('/admin/usuarios/role', authenticate, requireAdmin, pages.adminToggleRole);

module.exports = router;