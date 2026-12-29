# GoAxonAI

GoAxonAI is a job-search and career-support platform with job discovery, AI-assisted matching, resume tools, application tracking, and a browser-based application assistant.

## Features

- **Job search:** Browse, search, and filter aggregated job listings; save jobs for later.
- **AI job matching:** Compare a resume with a job description or a listing in the job database.
- **Resume builder:** Create and tailor resumes, including LaTeX-based output.
- **Application tracking:** Track job applications and their status.
- **AxonMap™:** Explore job locations in Bengaluru, Hyderabad, across India, and globally. Locations not covered by built-in coordinates are geocoded through OpenStreetMap; locations that cannot be resolved remain visible in the list without a misleading map pin.
- **AxonApply™:** Browser-extension-assisted application workflows. The user reviews and controls final submission.
- **Accounts and administration:** Authentication, profiles, subscription/payment flows, and admin tools.

## Technology

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Zustand, Leaflet
- **Backend:** Node.js 20, Express, Prisma
- **Database:** PostgreSQL
- **Integrations:** Groq for AI features, OpenStreetMap for maps and city geocoding, plus configured job-source and payment integrations

## Repository layout

```text
frontend/             React application
backend/              Express API, scrapers, and Prisma schema
axonapply-extension/  AxonApply™ Chrome extension
docs/                 Developer and product documentation
.github/workflows/    Build and unit-test workflows
```

## Requirements

- Node.js 20
- PostgreSQL
- Credentials for any optional integrations you plan to use

Backend and frontend dependencies are managed separately. Each app has its own `.env.example`; copy it to `.env` in that app's directory and fill in the values needed for your local setup. Keep secrets out of source control. Values prefixed with `VITE_` are included in the browser bundle and must not contain secrets.

## Local development

### 1. Configure the backend

Set `DATABASE_URL` and `JWT_SECRET` in `backend/.env`. Add optional integration keys such as `GROQ_API_KEY` when you need those features.

```bash
cd backend
npm ci
npm run db:generate
npm run db:push
npm run dev
```

The API starts on `http://localhost:5000` by default. `PORT` can override the port.

### 2. Configure and start the frontend

The frontend defaults to `http://localhost:5000/api` for its API. Set `VITE_API_URL` in `frontend/.env` if your backend uses a different URL.

```bash
cd frontend
npm ci
npm run dev
```

Vite prints the local frontend URL when it starts (normally `http://localhost:5173`).

### 3. Optional: run the job scrapers

Configure the required source credentials in `backend/.env`, then run:

```bash
cd backend
npm run scrape
```

## Job Map and geocoding

The Job Map loads recent jobs and India-eligible listings. Bengaluru and Hyderabad use built-in city/neighborhood coordinates; other Indian locations are looked up through OpenStreetMap Nominatim. Coordinates and no-match responses are cached in PostgreSQL. A database advisory lock serializes uncached lookups across backend instances that share the same database.

The `GeocodedLocation` cache model is part of the Prisma schema. Run `npm run db:generate` and `npm run db:push` from `backend/` before using the updated map against a database that has not yet been updated. `OSM_GEOCODER_URL` can point to a self-hosted Nominatim-compatible `/search` endpoint; otherwise the public Nominatim endpoint is used. See the [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/).

## Useful commands

| Directory | Command | Purpose |
| --- | --- | --- |
| `frontend/` | `npm run dev` | Start the Vite development server |
| `frontend/` | `npm run build` | Create the production frontend build |
| `frontend/` | `npm run preview` | Preview the production build |
| `backend/` | `npm run dev` | Start the API with Nodemon |
| `backend/` | `npm start` | Start the API |
| `backend/` | `npm run db:generate` | Generate the Prisma client |
| `backend/` | `npm run db:push` | Apply the Prisma schema to the database |
| `backend/` | `npm run db:studio` | Open Prisma Studio |
| `backend/` | `npm run scrape` | Run configured job scrapers |

## Tests and CI

Run the focused checks from the corresponding directory:

```bash
# Frontend production build
cd frontend
npm run build

# Backend LaTeX utility test
cd ../backend
node --test test/latex.test.js

# Job Map geocoder input/result tests
node --test test/mapGeocoder.test.js
```

GitHub Actions runs the frontend production build and the isolated backend LaTeX test on relevant pull requests and pushes to `main`. These workflows validate changes; they do not deploy the application. See [Developer Docs](docs/DEVELOPER.md) for additional local-development and extension instructions.

## API overview

The API is mounted under `/api`. Main route groups include:

- `/auth` — registration, login, and OAuth
- `/jobs` — listings, search, saved jobs, and map geocoding
- `/applications` — application tracking
- `/resume`, `/ai`, and `/ai-match` — resume and AI features
- `/payments` — payment and subscription operations
- `/profile`, `/admin`, and `/axon-apply` — account, administration, and application-assistant operations

The health endpoint is `GET /api/health`.
