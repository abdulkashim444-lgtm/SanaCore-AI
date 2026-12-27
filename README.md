# SanaCore AI

A basic question-answering chat assistant — built to answer everyday human
questions in a clean chat UI.

**Live:** https://sanacore-ai.vercel.app

Learning prototype, not an enterprise
platform: there is no database, auth/RBAC, or SaaS layer in this repo.

## What is in this repo

- **Frontend** — React + TypeScript + TanStack Start chat UI in `src/`
  (routes, sidebar, chat window, markdown rendering, model picker).
- **Backend** — TanStack Start server route `src/routes/api/chat.ts`, which
  streams responses from an AI gateway (`src/lib/ai-gateway.server.ts`).
  Allowed models are an allowlist in that file (Gemini/GPT variants via the
  gateway).
- A gateway API key is required for answers: set `AI_GATEWAY_API_KEY` in
  `.env` (locally) or in your deployment's environment variables. Without
  it, `/api/chat` returns an honest `500 Missing AI_GATEWAY_API_KEY` error —
  no fake AI answers are generated.

## Run locally

```bash
npm install
cp .env.example .env   # then set AI_GATEWAY_API_KEY in .env for real answers
npm run dev
```

Open the printed localhost URL. `npm run build` produces a production
build (Nitro, Vercel preset).

## Limitations

- Chat requires a gateway API key; there is no offline/demo model.
- Conversations are kept in browser-side state (`src/lib/chat-store.ts`),
  not in a database. No accounts, document/PDF analysis, or WebSocket
  layer.
