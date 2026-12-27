# SanaCore AI (learning prototype)

> **Status: restored original source, runnable.** The original frontend and
> backend were recovered from the committed zip archive (`sanacore-ai (1).zip`,
> since removed) and committed as source, so a fresh clone can install and
> run. This is a learning prototype, not an enterprise platform: there is no
> database, auth/RBAC, or SaaS layer in this repo.

## What is actually in this repo

- **Frontend** — React + TypeScript + TanStack Start chat UI in `src/` — built to answer basic human questions
  (routes, sidebar, chat window, markdown rendering, model picker).
- **Backend** — TanStack Start server route `src/routes/api/chat.ts`, which
  streams responses from the Lovable AI Gateway
  (`src/lib/ai-gateway.server.ts`) using the `LOVABLE_API_KEY` environment
  variable. Allowed models are an allowlist in that file (Gemini/GPT variants
  via the gateway).
- Without `LOVABLE_API_KEY`, `/api/chat` returns an honest
  `500 Missing LOVABLE_API_KEY` error — no fake AI answers are generated.
- The original 1.3 MB logo PNG could not be pushed through the text-only
  push route, so imports point to a small `src/assets/sanacore-logo.svg`
  placeholder mark instead.

## Run locally (verified)

```bash
npm install
cp .env.example .env   # then set LOVABLE_API_KEY in .env for real answers
npm run dev
```

Open the printed localhost URL. `npm run build` produces a production build.

## Limitations

- Chat requires a Lovable AI Gateway key; there is no offline/demo model.
- Conversations are kept in browser-side state (`src/lib/chat-store.ts`),
  not in a database. No accounts, document/PDF analysis, or WebSocket layer.
- An earlier README described an "enterprise-grade" platform with
  FastAPI/PostgreSQL/Redis/JWT — none of that is in this repository.
