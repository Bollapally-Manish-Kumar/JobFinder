# GoAxonAI Developer Docs

_Last updated: 2026-12-04_

This document is a quick guide for developing and running GoAxonAI locally (frontend, backend, and the AxonApply™ extension folder).

## Maintainer

Developed and maintained by **Bollapally Manish Kumar**.

Contact: goaxonai@gmail.com

## Repo Layout

- `frontend/` — Vite + React + Tailwind
- `backend/` — Express API + Prisma
- `axonapply-extension/` — Chrome extension (AxonApply™)

## Requirements

- Node.js 20 (matches the backend Docker image and CI)
- PostgreSQL (Neon or local development database)

## Backend Setup (Express + Prisma)

From `backend/`:

```bash
npm ci
npm run db:generate
npm run db:push
npm run dev
```

Common environment variables:

- `DATABASE_URL`
- `JWT_SECRET`
- `FRONTEND_URL`
- `PORT`
- `GROQ_API_KEY` (or other AI provider keys, depending on features)

## Frontend Setup (Vite)

From `frontend/`:

```bash
npm ci
npm run dev
```

The repository includes `.env.example` files in both `backend/` and `frontend/`. Copy each to `.env` in its directory and set only the credentials needed for your development setup. Do not commit `.env` files or use production secrets for local testing.

## GitHub Actions and Tests

Two workflows run on pull requests and pushes to `main` when their respective files change:

- `Frontend CI` runs `npm ci` and `npm run build` from `frontend/`.
- `Backend Unit Checks` runs `node --test test/latex.test.js` from `backend/`.

The backend authentication test needs a database, and AI integration tests make live Groq API calls; they are not included in CI. The frontend lint script is not included because the repository currently has no ESLint configuration. Run the isolated backend check locally with:

```bash
cd backend
node --test test/latex.test.js
```

## AxonApply™ Extension

The extension source is in `axonapply-extension/`.

For local testing:

1. Open Chrome → `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** → select the `axonapply-extension/` folder

In-app install guide: `/axonapply/install`
