# WorkSphere Analytics API

## Overview
FastAPI service providing project health, team workload, cycle-time, and delivery analytics.

## Running locally
Install dependencies:
python -m pip install -r requirements.txt

Start the service:
uvicorn app.main:app --reload --port 8000

Base URL: http://localhost:8000

## API documentation
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc
- OpenAPI JSON: http://localhost:8000/openapi.json
- API prefix: /api/v1/analytics
- API version: 1.0.0

## Endpoints

| Method | Endpoint | Authentication |
|---|---|---|
| GET | /api/v1/analytics/health | Public |
| GET | /api/v1/analytics/ready | Public |
| POST | /api/v1/analytics/project-health | API key |
| POST | /api/v1/analytics/workload | API key |
| POST | /api/v1/analytics/cycle-time | API key |
| POST | /api/v1/analytics/delivery | API key |

## Authentication
Protected endpoints require:
X-Service-Api-Key: <service-api-key>

Configure the service API key through the ANALYTICS_SERVICE_API_KEY environment setting. Never commit the real key.

## Request validation
- Organization IDs must be valid UUIDs.
- Each request accepts at most 10,000 tasks.
- Unknown request fields are rejected.
- Task organization IDs must match the request organization.
- Project analytics tasks must also match the requested project.
- Status values: todo, in_progress, review, completed.
- Estimated and actual hours cannot be negative.
- Completion percentage must be between 0 and 100.

Invalid request data returns HTTP 422. Missing or invalid service keys return HTTP 401.

## Postman
Import docs/WorkSphere-Analytics.postman_collection.json.

Set collection variables:
- baseUrl = http://localhost:8000
- serviceApiKey = your configured service key

Do not commit real credentials.

## Tests
Run from this directory:
python -m pytest
