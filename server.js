
require('dotenv').config();

const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const { URL } = require('node:url');

const { sequelize } = require('./src/models');
const pageRoutes = require('./src/routes/pageRoutes');
const authRoutes = require('./src/routes/authRoutes');

const app = express();


app.use((req, res, next) => {
    console.log("\n========== DIAGNÓSTICO ==========");
    console.log("MÉTODO:", req.method);
    console.log("URL:", req.originalUrl);
    console.log("ORIGIN:", req.get("Origin"));
    console.log("REFERER:", req.get("Referer"));
    console.log("SEC-FETCH-SITE:", req.get("Sec-Fetch-Site"));
    console.log("SEC-FETCH-MODE:", req.get("Sec-Fetch-Mode"));
    console.log("CONTENT-TYPE:", req.get("Content-Type"));
    console.log("=================================\n");

    next();
});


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
            imgSrc: ["'self'", 'data:'],
            scriptSrc: ["'self'"],
            connectSrc: ["'self'"],

            // Não forçar HTTPS durante o desenvolvimento local
            upgradeInsecureRequests: isProduction ? [] : null
        }
    },

    // HSTS somente em produção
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
app.use(express.static(
    path.join(__dirname, 'public')
));

// Validação de origem das requisições
app.use((req, res, next) => {

    const metodosProtegidos = [
        'POST',
        'PUT',
        'PATCH',
        'DELETE'
    ];

    if (!metodosProtegidos.includes(req.method)) {
        return next();
    }

    const origin = req.get('Origin');
    const host = req.get('Host');

    // Requisições sem Origin mantêm o comportamento anterior.
    if (!origin) {
        return next();
    }

    try {

        if (origin === 'null') {
            return res.status(403).send('Origem inválida.');
        }

        const originUrl = new URL(origin);

        const origemEsperada = `${req.protocol}://${host}`;

        console.log('--- VALIDAÇÃO DE ORIGEM ---');
        console.log('Recebida:', originUrl.origin);
        console.log('Esperada:', origemEsperada);

        if (originUrl.origin !== origemEsperada) {
            return res.status(403).send(
                'Origem da requisição não permitida.'
            );
        }

        next();

    } catch (error) {

        console.error(
            'Erro na validação de origem:',
            error.message
        );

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

        await sequelize.sync();

        app.listen(PORT, () => {
            console.log(
                `ASTERION rodando em http://localhost:${PORT}/cadastro`
            );
        });

    } catch (error) {

        console.error(
            'Falha ao iniciar aplicação:',
            error.message
        );

        process.exit(1);
    }
}

startServer();