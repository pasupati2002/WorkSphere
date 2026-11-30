# WorkSphere

WorkSphere is a multi-tenant project management and workflow platform. It is designed to support organizations, teams, projects, milestones, tasks, collaboration, notifications, and analytics.

## Architecture

- `frontend/` — Next.js and TypeScript web application.
- `backend/` — Node.js and Express REST API, authentication, organization and project management, task workflows, notifications, attachments, and webhooks.
- `analytics-service/` — Python FastAPI service for project health, workload, cycle-time, and delivery analytics.
- `python-processor/` — Python CSV processing, task validation, productivity metrics, and report generation.
- PostgreSQL — relational application database.
- Redis and BullMQ — background job queues and worker processing.

Architecture and data flow: `docs/architecture/architecture-and-data-flow.md`

## Prerequisites

- Node.js and npm.
- Python 3.12 or later.
- PostgreSQL.
- Redis.

## Run locally

### Backend API

```powershell
cd backend
npm install
npm run dev
```

Backend default URL: `http://localhost:5000`
API documentation: `http://localhost:5000/api-docs`

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

Frontend default URL: `http://localhost:3000`

### Analytics API

```powershell
cd analytics-service
python -m pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Analytics API default URL: `http://localhost:8000`
Interactive documentation: `http://localhost:8000/docs`

### Python processor

See `python-processor/README.md` for setup, CSV processing, and report-generation instructions.

## Configuration and secrets

- Configure local environment variables using the component `.env.example` templates.
- Keep real `.env` files, passwords, API keys, and tokens out of Git.
- Do not use example credentials in a production environment.

## Tests

- Backend: run `npm test` from `backend/`.
- Frontend: run `npm test` from `frontend/`.
- Python processor: run `python -m pytest` from `python-processor/`.
- Analytics API: run `python -m pytest` from `analytics-service/`.
- Frontend browser tests: run `npx playwright test` from `frontend/`.

## Continuous integration

GitHub Actions workflow: `.github/workflows/ci.yml`.

The workflow is configured to run:
- Backend tests and TypeScript build.
- Frontend lint, tests, and production build.
- Python processor tests.
- Analytics service tests.
- Docker image builds for all four components.
- Playwright browser tests.

Triggers include pushes to `main` and `feature/**`, pull requests targeting `main`, and manual workflow dispatch. Check the GitHub Actions tab for actual run results; configuration alone does not prove a successful run.

## API documentation

- Backend OpenAPI: `backend/docs/openapi.yaml`.
- Backend Postman collection: `backend/docs/WorkSphere.postman_collection.json`.
- Analytics Postman collection: `analytics-service/docs/WorkSphere-Analytics.postman_collection.json`.

## Operations and evidence

- Architecture: `docs/architecture/architecture-and-data-flow.md`.
- Backup and restore evidence: `docs/backup-restore-evidence.md`.
- Backup and recovery procedure: `docs/deployment/DATABASE-BACKUP-RECOVERY.md`.
- Incident response: `docs/incident-response.md`.

## Current limitations

- Production hosting, public domain, HTTPS, and production monitoring are not yet verified.
- Docker and Docker Compose files exist, but container builds and runtime have not been verified.
- Python processing and analytics integration with the main application remains outstanding.
- Attachment storage currently uses local filesystem storage rather than verified cloud object storage.
- GitHub Actions CI is configured for pushes to `main` and `feature/**`, and pull requests targeting `main`. Its successful execution on GitHub and branch protection are not yet verified.

## Component guides

- Backend: `backend/README.md`.
- Frontend: `frontend/README.md`.
- Analytics: `analytics-service/README.md`.
- Python processor: `python-processor/README.md`.
