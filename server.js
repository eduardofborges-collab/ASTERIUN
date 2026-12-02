require('dotenv').config();

const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const { URL } = require('node:url');

const { sequelize, seedInitialProducts } = require('./src/models');
const pageRoutes = require('./src/routes/pageRoutes');
const authRoutes = require('./src/routes/authRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error(
        'JWT_SECRET ausente ou muito curto. Configure um segredo de pelo menos 32 caracteres no .env.'
    );
}

// Configurações do EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'src', 'views'));

// Cabeçalhos de segurança
const isProduction = process.env.NODE_ENV === 'production';

app.use(helmet({
    referrerPolicy: {
        policy: 'strict-origin-when-cross-origin'
    },
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: [
                "'self'",
                "'unsafe-inline'",
                'https://fonts.googleapis.com'
            ],
            fontSrc: [
                "'self'",
                'https://fonts.gstatic.com',
                'data:'
            ],
            imgSrc: ["'self'", 'data:', 'https://*.stripe.com'],
            scriptSrc: ["'self'", 'https://js.stripe.com'],
            connectSrc: ["'self'", 'https://api.stripe.com'],
            formAction: ["'self'", 'https://checkout.stripe.com'],
            upgradeInsecureRequests: isProduction ? [] : null
        }
    },
    strictTransportSecurity: isProduction ? undefined : false
}));

// Processamento das requisições
app.use(express.urlencoded({
    extended: false,
    limit: '10kb'
}));

app.use(express.json({
    limit: '10kb'
}));

app.use(cookieParser());

// Arquivos estáticos
app.use(express.static(path.join(__dirname, 'public')));

// Validação de origem das requisições
app.use((req, res, next) => {
    const metodosProtegidos = ['POST', 'PUT', 'PATCH', 'DELETE'];

    if (!metodosProtegidos.includes(req.method)) {
        return next();
    }

    const origin = req.get('Origin');
    const host = req.get('Host');

    if (!origin) {
        return next();
    }

    try {
        if (origin === 'null') {
            return res.status(403).send('Origem inválida.');
        }

        const originUrl = new URL(origin);
        const origemEsperada = `${req.protocol}://${host}`;

        if (originUrl.origin !== origemEsperada) {
            return res.status(403).send('Origem da requisição não permitida.');
        }

        next();
    } catch (error) {
        console.error('Erro na validação de origem:', error.message);
        return res.status(403).send('Origem inválida.');
    }
});

// Variáveis disponíveis nas views
app.use((req, res, next) => {
    res.locals.currentUser = null;
    next();
});

// Rotas
app.use('/', pageRoutes);
app.use('/auth', authRoutes);

// Página 404
app.use((req, res) => {
    res.status(404).render('pages/404', {
        title: 'Página não encontrada'
    });
});

// Tratamento global de erros
app.use((err, req, res, next) => {
    console.error('Erro na aplicação:', err);
    res.status(500).render('pages/error', {
        title: 'Erro',
        message: 'Ocorreu um erro inesperado. Tente novamente.'
    });
});

// Inicialização do servidor
async function startServer() {
    try {
        await sequelize.authenticate();
        console.log('PostgreSQL conectado.');

        await sequelize.sync({ alter: true });
        await seedInitialProducts();

        app.listen(PORT, () => {
            console.log(`ASTERION rodando em http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Falha ao iniciar aplicação:', error.message);
        process.exit(1);
    }
}

startServer();