# SanaCore AI (learning prototype)

> **Status: minimal recreated frontend — learning prototype.** The original
> app source was never committed to this repo (only a zip archive and config
> files were pushed), so a fresh clone could not run. The frontend in `src/`
> is a small honest recreation: a chat UI that talks to Google Gemini using
> **your own API key**, kept only in the browser tab's memory. This is not an
> enterprise platform; there is no backend, database, auth, or SaaS layer.

## What is actually in this repo

- `src/` — React + TypeScript chat UI (`src/main.tsx`, `src/App.tsx`,
  `src/index.css`), labelled "LEARNING PROTOTYPE" in the UI.
- With a Gemini API key pasted in the UI, questions go directly from the
  browser to Google's Gemini API (`gemini-2.0-flash`) and real answers come
  back. The key is never stored, logged, or sent anywhere except Google.
- Without a key, the UI honestly says it is in demo mode and generates no
  fake AI answer.
- `sanacore-ai (1).zip` — legacy archive from the original incomplete push,
  left in place pending the owner's decision (restore original source from
  it, or delete now that `src/` is committed). It is not needed to run.
- `tsconfig.tsbuildinfo` — stale build artifact from the original push;
  safe to delete (now covered by `.gitignore`).

## What it does not include

An earlier version of this README described an "enterprise-grade" platform.
None of the following are in this repository: FastAPI/Node backend,
PostgreSQL, Redis, JWT/RBAC auth, WebSockets, document/PDF analysis,
multi-turn memory, or any deployment configuration.

## Run locally

```bash
npm install
npm run dev
```

Then open the printed localhost URL and optionally paste your own Gemini
API key. Never commit a real key; `.env` files are gitignored.

## Limitations

- Single-page chat only; conversation history is not persisted and only
  user turns are sent as context.
- Bring-your-own-key from the browser is a learning setup, not a production
  architecture (a real product would call the model from a backend).
