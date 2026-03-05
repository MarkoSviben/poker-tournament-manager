# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

```bash
# Start backend (port 3001)
cd server && npm run dev

# Start frontend (port 5173, proxies /api to :3001)
cd client && npm run dev

# Type-check
cd server && npx tsc --noEmit
cd client && npx tsc --noEmit

# Lint frontend
cd client && npm run lint

# Build for production
cd server && npm run build    # outputs to server/dist/
cd client && npm run build    # outputs to client/dist/
```

## Environment Variables

- `PORT` — server port (default 3001)
- `HOST` — server bind address (default 0.0.0.0)
- `DATA_DIR` — SQLite storage directory (default `server/data/`)
- `JWT_SECRET` — JWT signing secret (change in production!)

## Architecture

Full-stack TypeScript poker tournament director. React + Vite frontend, Express + SQLite backend.

### Backend (`server/src/`)

- **Entry**: `index.ts` — Express app, mounts routes under `/api`, serves built frontend as static files in production
- **Database**: SQLite via `better-sqlite3`. Schema in `db/migrations.ts` with ALTER TABLE migrations for evolution. DB path configurable via `DATA_DIR` env var
- **Auth**: Username + password with bcrypt. JWT tokens (8h expiry) via `middleware/auth.ts`. Super admin (id=1) seeded on first run (`marko1701` / `Admin3451`)
- **Route mounting**: entries, tables, payouts, tickets all mount under `/api/tournaments` alongside the main tournaments router

### Frontend (`client/src/`)

- **Routing**: React Router in `App.tsx`. All routes wrapped in `ProtectedRoute` except `/login`. Display and Tables pages have no Header/AppLayout (open in separate windows)
- **State**: AuthContext for global auth. Pages manage own state via `useState` + `api` calls
- **API client**: `api/client.ts` — fetch wrapper, auto-injects JWT from localStorage, redirects to `/login` on 401
- **Timer**: `hooks/useTimer.ts` — client-side countdown from server timestamps, ticks locally every 1s, syncs via polling every 5s

### Tournament State Machine

`registration` → `running` ↔ `paused` → `finished`

Timer tracked via: `level_started_at` (ISO timestamp), `elapsed_seconds_before_current` (accumulated seconds from prior levels), `level_elapsed_on_pause` (seconds in current level when paused). On resume, `level_started_at` is backdated to preserve continuity.

### Key Conventions

- All money stored in **cents** (integers). Frontend formats: `(cents / 100).toFixed(2)`. Forms multiply by 100
- Ticket numbers are **per-tournament** sequential, not global
- Addon has per-player counter ("ADD-ON #1", "#2"...); rebuy does not
- Max 9 players per table; auto-seating uses round-robin
- All data (players, tournaments, blind structures) scoped by `admin_id` — each admin sees only their own data
- Super admin (id=1) has exclusive access to `/admin` routes and page
- CSS custom properties (`--casino-dark`, `--casino-green`, `--casino-gold`, `--casino-red`, `--casino-felt`) defined in `client/src/index.css`
- Client TypeScript uses `verbatimModuleSyntax` — type imports must use `import { type Foo }`

### Deployment

Dockerized for Railway. Server serves both API (`/api/*`) and built frontend (static files from `client/dist/`). SQLite persisted via mounted volume at `/data`. Health check at `GET /health` (no auth).
