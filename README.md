# TA-Chegar

Sistema web da **Tá Chegar Express** – Logística e Distribuição, Lda.: website institucional, rastreio de encomendas em tempo real, área do cliente, painel de operações e aplicação do estafeta.

## Tecnologias

- **Backend:** Node.js, Express, TypeScript, Zod, JWT, bcrypt, base de dados JSON local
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

A API fica disponível em `http://127.0.0.1:4100` e cria a base de dados `backend/data/db.json` automaticamente na primeira execução.

Para desenvolvimento:

```bash
npm run dev
```

Variáveis de ambiente disponíveis em `backend/.env.example`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Build de produção:

```bash
npm run build
```

O backend serve automaticamente o build estático de `frontend/dist`.
