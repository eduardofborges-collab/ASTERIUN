const jwt = require('jsonwebtoken');
const { User } = require('../models');

const cookieName = process.env.COOKIE_NAME || 'asterion_token';

async function authenticate(req, res, next) {
  try {
    const token = req.cookies[cookieName];
    if (!token) return res.redirect('/login');

    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256']
    });

    const user = await User.findByPk(decoded.id);
    if (!user) return res.redirect('/login');

    req.user = user;
    res.locals.currentUser = user;
    next();
  } catch (error) {
    res.clearCookie(cookieName, cookieOptions());
    return res.redirect('/login');
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).render('pages/error', {
      title: 'Acesso negado',
      message: 'Você não tem permissão para acessar esta área.'
    });
  }
  next();
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/'
  };
}

module.exports = { authenticate, requireAdmin, cookieOptions, cookieName };