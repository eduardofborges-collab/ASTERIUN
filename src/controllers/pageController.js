
function home(req, res) {
    res.render('pages/home', {
        title: 'ASTERION PERIPHERALS'
    });
}

function account(req, res) {
    res.render('pages/conta', {
        title: 'Minha conta',
        user: req.user
    });
}

function register(req, res) {
    res.render('pages/cadastro', {
        title: 'Criar conta',
        error: null,
        values: {
            name: '',
            email: ''
        }
    });
}


function login(req, res) {
    const registered = req.query.registered === '1';

    res.render('pages/login', {
        title: 'Entrar',
        error: null,
        registered: registered,
        values: {
            email: ''
        }
    });
}


module.exports = {
    home,
    account,
    register,
    login
};
