# ASTERION PERIPHERALS

Primeira base funcional da loja ASTERION PERIPHERALS.

## Requisitos
- Node.js 18+
- PostgreSQL
- npm

## Instalação
1. Crie o banco no PostgreSQL:
   ```sql
   CREATE DATABASE asterion_db;
   ```
2. Instale as dependências:
   ```bash
   npm install
   ```
3. Copie `.env.example` para `.env` e configure usuário/senha do PostgreSQL.
4. Gere um segredo JWT longo e aleatório e coloque em `JWT_SECRET`.
5. Inicie:
   ```bash
   npm run dev
   ```
6. Acesse `http://localhost:3000`.

## Rotas
- `GET /` página inicial
- `GET /cadastro` formulário de cadastro
- `POST /auth/cadastro` cria usuário
- `GET /login` formulário de login
- `POST /auth/login` autentica
- `GET /conta` página protegida
- `POST /auth/logout` encerra a sessão

## Segurança nesta base
- bcrypt com fator de custo 12; a senha nunca é armazenada em texto puro.
- JWT assinado com HS256, validade configurável e cookie HttpOnly.
- Cookie SameSite=Strict; Secure habilitado em produção.
- Middleware verifica o JWT e consulta o usuário no banco.
- Validação no backend e limite de tentativas em login/cadastro.
- Helmet e verificação de Origin para métodos que alteram dados.
- EJS escapa automaticamente valores renderizados com `<%= %>`.