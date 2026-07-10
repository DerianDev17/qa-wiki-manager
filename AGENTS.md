# AGENTS.md

## Project Structure
FastAPI backend (port 8000) + React/Vite frontend (port 3000), SQLite at `data/qa_wiki.db`

## Backend
- Entry: `python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload`
- Config: `backend/app/config.py` (pydantic-settings, `.env` supported)
- Key env vars: `SECRET_KEY` (ephemeral if not set), `DEBUG=true`, `CORS_ORIGINS`
- Database migrations: `python backend/migrate_db.py`
- Test: `cd backend && pytest -v` (pytest.ini sets `asyncio_mode = auto`)

## Frontend
- Dev: `cd frontend && npm run dev` (port 3000, proxies `/api` to backend:8000)
- Build: `npm run build` (tsc && vite build)
- TypeScript: `npx tsc --noEmit`
- Unit tests: `npm test` (vitest, excludes `tests/e2e/**`)
- E2E tests: `npx playwright install` then `npm run test:e2e`
  - Playwright auto-starts both backend and frontend servers

## PDF Generation
Requires LibreOffice installed. Template DOCX files go in `backend/assets/`, output to `output/`

## Auth
Uses `SECRET_KEY` env var. If unset, uses ephemeral key (insecure sessions).

## Engineering Standards
- For every new feature, bugfix, or user-facing improvement, add or update automated tests before implementation whenever behavior changes.
- Run the relevant verification before reporting completion:
  - Backend changes: `cd backend && pytest -v`
  - Frontend logic/UI changes: `cd frontend && npx tsc --noEmit && npm test -- --run`
  - Frontend production readiness: `cd frontend && npm run build`
- Keep changes small, cohesive, and aligned with existing FastAPI, React, and Vite patterns.
- Prefer clean, explicit code over clever abstractions; extract helpers only when they reduce real duplication or complexity.
- Preserve security defaults: `DEBUG` must default to `false`, CORS must stay explicit, and secrets must not be hardcoded for production.
- For Jira-like product iterations, prioritize dense issue/project workflows, clear status surfaces, keyboard-friendly controls, and responsive layouts.
