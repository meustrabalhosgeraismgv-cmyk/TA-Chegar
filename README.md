# TA-Chegar

Sistema web da **Tá Chegar Express** – Logística e Distribuição, Lda.: website institucional, rastreio de encomendas em tempo real, área do cliente, painel de operações, gestão de rotas/operadores e aplicação do estafeta.

**Em produção:**
- Website: https://ta-chegar-express.netlify.app
- API: https://ta-chegar-api.onrender.com (health check: `/api/health`)

## Tecnologias

- **Backend:** Node.js, Express, TypeScript, Zod, JWT, bcrypt, MongoDB Atlas em produção (JSON local em desenvolvimento), Brevo (email transacional e contactos)
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Leaflet / React Leaflet

## Estrutura

```text
backend/   API REST, autenticação, encomendas, manifestos, mapa, rotas, operadores e seed
frontend/  SPA React (website, portal do cliente, operações, gestão TI e estafeta)
```

## Perfis e permissões

- **Cliente (`client`):** criado apenas pelo auto-registo no site; acede ao portal, encomendas e perfil.
- **Estafeta (`agent`):** criado pelo TI/Administrador no painel de operações; acede à aplicação do estafeta.
- **Operador (`operator`):** criado pelo TI/Administrador; acede ao painel de operações, encomendas, manifestos, reconciliação, incidentes e gestão de rotas/tarifas.
- **TI / Administrador (`admin`):** conta operadora inicial definida por `ADMIN_EMAIL`; além das funções do operador, gere operadores, configurações institucionais, itens do site (serviços, zonas e outros conteúdos com imagem) e credenciais de qualquer operador.

O registo público cria sempre uma conta de cliente, mesmo que o pedido inclua outro perfil.

## Rotas e tarifas

As rotas são configuradas no painel **Operações → Rotas & Tarifas** e guardadas na base de dados. Cada rota define nome, nome curto, províncias, preço base, preços opcionais por peso (`small`, `med`, `large`) e estado activo. O simulador, a tabela pública de tarifas, a cotação e a criação de encomendas usam apenas rotas activas. A urgência acresce 25% e o COD tem comissão de 5%.

A base arranca limpa: sem encomendas, manifestos, incidentes ou contas de demonstração. A primeira execução cria apenas o operador TI, as rotas base, as configurações, os itens públicos base (serviços, incluindo **Tá Chegar Kwik - Huambo** e **Tá Chegar Kwik Luanda**, e zonas) e a base de conhecimento do assistente.

## Itens do site e imagens

O Administrador gere os conteúdos públicos em **Operações → Itens do site** (API `/api/ops/site-items`, apenas `admin`). Cada item tem categoria (`servico`, `zona` ou `geral`), título, subtítulo, descrição, preço/etiqueta, texto de botão, link, ícone, imagem opcional, rota associada, ordem e visibilidade.

- Serviços activos aparecem no site, no modal de recolha e como opções de serviço; a rota associada é pré-selecionada.
- Zonas activas aparecem na página inicial e em Cobertura.
- Outros itens activos aparecem na página de Serviços.
- A imagem pode ser carregada do dispositivo (JPG/PNG/WEBP, optimizada no navegador e guardada como data URL) ou indicada por URL. O endpoint público `/api/config` devolve apenas itens activos, ordenados por `order`.

## Instalação e execução

### Backend

```bash
cd backend
npm install
npm run build
npm start
```

A API fica disponível em `http://127.0.0.1:4100`. Sem `MONGODB_URI`, usa a base local `backend/data/db.json`; com `MONGODB_URI` definido, usa MongoDB Atlas (base configurável por `MONGODB_DB`, por omissão `tachegar_express`).

Para desenvolvimento:

```bash
npm run dev
```

Variáveis de ambiente disponíveis em `backend/.env.example`. Em produção (`NODE_ENV=production`) são obrigatórios `JWT_SECRET` e `MONGODB_URI`. Configurar também:

- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`: conta TI/Administrador inicial. A conta é criada apenas se não existir; alterar a palavra-passe posteriormente no perfil.
- `CLIENT_ORIGIN`: origens permitidas do frontend.
- `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`, `BREVO_LIST_ID` e `APP_URL`: email de boas-vindas e sincronização de contactos.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Build de produção (indicar a URL da API):

```bash
VITE_API_URL=https://ta-chegar-api.onrender.com npm run build
```

O backend local serve automaticamente o build estático de `frontend/dist`; em produção o frontend é publicado na Netlify com redirect SPA.
