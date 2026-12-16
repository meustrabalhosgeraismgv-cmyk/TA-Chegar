# TA-Chegar

Sistema web da **Tá Chegar Express** – Logística e Distribuição, Lda.: website institucional, rastreio de encomendas em tempo real, área do cliente, painel de operações e aplicação do estafeta.

**Em produção:**
- Website: https://ta-chegar-express.netlify.app
- API: https://ta-chegar-api.onrender.com (health check: `/api/health`)

## Tecnologias

- **Backend:** Node.js, Express, TypeScript, Zod, JWT, bcrypt, MongoDB Atlas em produção (JSON local em desenvolvimento), Brevo (email transacional e contactos)
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Leaflet / React Leaflet

## Estrutura

```text
backend/   API REST, autenticação, encomendas, manifestos, mapa e seed
frontend/  SPA React (website, portal do cliente, operações e estafeta)
```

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

Variáveis de ambiente disponíveis em `backend/.env.example`. Em produção (`NODE_ENV=production`) são obrigatórios `JWT_SECRET` e `MONGODB_URI`. Para email de boas-vindas e sincronização de contactos, configurar `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`, `BREVO_LIST_ID` e `APP_URL`.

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
