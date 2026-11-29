# WorkSphere Backend API

## Overview
Node.js and Express REST API for authentication, organizations, projects, tasks, comments, notifications, attachments, and webhooks.

## Running locally
From the backend directory:
- npm install
- npm run dev

Default URL: http://localhost:5000

## API documentation
- Swagger UI: http://localhost:5000/api-docs
- OpenAPI specification: docs/openapi.yaml
- OpenAPI version: 3.0.3
- Current route prefix: /api (not /api/v1)

## Authentication
Protected endpoints use JWT Bearer authentication:
Authorization: Bearer <access-token>

Use POST /api/auth/login to obtain tokens, POST /api/auth/refresh to rotate a refresh token, and POST /api/auth/logout to revoke the current session. Access tokens expire after 15 minutes.

## Endpoint groups
- /api/health and /api/db-health
- /api/auth
- /api/organizations
- /api/projects
- /api/tasks
- /api/comments
- /api/notifications
- /api/attachments
- /api/webhooks

See Swagger UI for request schemas, parameters, and responses.

## Validation and rate limits
- JSON request limit: 1 MB
- General API: 300 requests per 15 minutes
- Login and member registration: 10 requests per 15 minutes
- Organization registration: 5 requests per hour
- Task updates require a positive integer version; stale versions return HTTP 409.
- Attachment uploads: maximum 10 MB; PDF, PNG, and JPEG.
- Webhook endpoints must use HTTPS and pass public-address validation.

## Postman
Import docs/WorkSphere.postman_collection.json.
Set collection variables:
- baseUrl = http://localhost:5000
- token = a valid access token

Do not commit real credentials or API secrets.

## Database migrations
Run npm run migrate from the backend directory.

## Current limitations
- No URL-based version prefix for the Node API.
- Attachments use local filesystem storage, not cloud object storage.
- Webhook delivery requires a configured HTTPS endpoint.
- OpenAPI documentation describes the contract but does not prove every runtime response.
