
const router = require('express').Router();

const pages = require('../controllers/pageController');
const { authenticate } = require('../middlewares/authMiddleware');

router.get('/', pages.home);
router.get('/home', pages.home);

router.get('/cadastro', pages.register);
router.get('/login', pages.login);

router.get('/conta', authenticate, pages.account);

module.exports = router;
