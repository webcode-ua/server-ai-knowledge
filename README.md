# AI Knowledge API Server

Node.js backend that serves frontend endpoints defined in:

`docs/frontend-api-contract.openapi.yaml`

## Stack

- Node.js + Express
- PostgreSQL (`pg`)
- Validation via `zod`
- LLM generation via Cerebras API

## Architecture

Feature-based modules with layered separation:

- `routes/controllers` (HTTP layer)
- `services` (business logic)
- `repositories` (data access)

Project structure:

```text
src/
├── core/
│   ├── config/
│   ├── db/
│   ├── errors/
│   ├── middleware/
│   └── utils/
├── modules/
│   ├── health/
│   ├── chat/
│   ├── drafts/
│   ├── write-jobs/
│   └── knowledge/
├── app.js
└── server.js
```

## Run

1. Install dependencies:

```bash
npm install
```

2. Create `.env` from `.env.example` and set variables:

- `DATABASE_URL`
- `CEREBRAS_API_KEY`

3. Start server:

```bash
npm run start
```

or development mode:

```bash
npm run dev
```

## Notes

- DB schema is auto-created on startup (`src/core/db/migrations.js`).
- `POST /v1/chat` creates draft artifacts only.
- `POST /v1/drafts/{id}/approve` requires `Idempotency-Key`.
- Write job processing is explicit via `POST /v1/write-jobs/process`.

## Vercel

- Entry point for Vercel serverless runtime: `api/index.js`
- Route rewrite is configured in `vercel.json` so endpoints stay the same (`/health`, `/v1/...`).
- `PORT` is not required on Vercel.
