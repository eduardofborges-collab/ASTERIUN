const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const { User } = require('../models');
const { cookieOptions, cookieName } = require('../middlewares/authMiddleware');

function showRegister(req, res) {
  res.render('pages/cadastro', { title: 'Criar conta', error: null, values: {} });
}

function showLogin(req, res) {
  res.render('pages/login', { title: 'Entrar', error: null, values: {}, queryRegistered: req.query.registered === '1' });
}

async function register(req, res) {
  const errors = validationResult(req);
  const values = { name: req.body.name, email: req.body.email };

  if (!errors.isEmpty()) {
    return res.status(422).render('pages/cadastro', {
      title: 'Criar conta',
      error: errors.array()[0].msg,
      values
    });
  }

  try {
    const name = String(req.body.name).trim();
    const email = String(req.body.email).trim().toLowerCase();
    const password = String(req.body.password);

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(409).render('pages/cadastro', {
        title: 'Criar conta',
        error: 'Este e-mail já está cadastrado.',
        values
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    await User.create({ name, email, password: hashedPassword });

    return res.redirect('/login?registered=1');
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).render('pages/cadastro', {
        title: 'Criar conta',
        error: 'Este e-mail já está cadastrado.',
        values
      });
    }
    throw error;
  }
}

async function login(req, res) {
  const errors = validationResult(req);
  const values = { email: req.body.email };

  if (!errors.isEmpty()) {
    return res.status(422).render('pages/login', {
      title: 'Entrar', error: errors.array()[0].msg, values
    });
  }

  const email = String(req.body.email).trim().toLowerCase();
  const password = String(req.body.password);

  const user = await User.scope('withPassword').findOne({ where: { email } });
  const validPassword = user
    ? await bcrypt.compare(password, user.password)
    : false;

  if (!validPassword) {
    return res.status(401).render('pages/login', {
      title: 'Entrar',
      error: 'E-mail ou senha incorretos.',
      values
    });
  }

  const token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1h', algorithm: 'HS256' }
  );

  res.cookie(cookieName, token, {
    ...cookieOptions(),
    maxAge: 60 * 60 * 1000
  });

  return res.redirect('/conta');
}

function logout(req, res) {
  res.clearCookie(cookieName, cookieOptions());
  return res.redirect('/');
}

module.exports = { showRegister, showLogin, register, login, logout };