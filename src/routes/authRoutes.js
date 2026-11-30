const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { body } = require('express-validator');
const controller = require('../controllers/authController');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: 'Muitas tentativas. Aguarde 15 minutos e tente novamente.'
});

const registerValidation = [
  body('name').trim().isLength({ min: 2, max: 100 })
    .withMessage('Informe um nome entre 2 e 100 caracteres.'),
  body('email').trim().isEmail().withMessage('Informe um e-mail válido.')
    .isLength({ max: 150 }).withMessage('E-mail muito longo.'),
  body('password').isLength({ min: 8, max: 72 })
    .withMessage('A senha deve ter entre 8 e 72 caracteres.'),
  body('confirmPassword').custom((value, { req }) => value === req.body.password)
    .withMessage('As senhas não coincidem.')
];

const loginValidation = [
  body('email').trim().isEmail().withMessage('Informe um e-mail válido.'),
  body('password').notEmpty().withMessage('Informe sua senha.')
];

router.get('/cadastro', controller.showRegister);
router.post('/cadastro', authLimiter, registerValidation, controller.register);
router.get('/login', controller.showLogin);
router.post('/login', authLimiter, loginValidation, controller.login);
router.post('/logout', controller.logout);

module.exports = router;