---
title: Switchboard
emoji: 🚦
colorFrom: blue
colorTo: purple
sdk: docker
app_port: 8080
---

# Switchboard

Switchboard is a feature-flag service with a web dashboard and an evaluation API. Flags are scoped to a project and to one of its two environments (`dev` or `prod`).

## What it does

- Create and manage projects, flags, and project-specific API keys.
- Set a flag to `ON`, `OFF`, or `MAINTENANCE` independently in Dev and Prod.
- Manage flag overview and status together, with separate sections for scheduled maintenance and targeting rules.
- Evaluate a flag for a sample user through `POST /evaluate`.
- Schedule a maintenance window with a client-facing message; the flag enters maintenance at the start and its previous state is restored at the end unless it was changed manually.
- Review flag and targeting-rule changes in the History page.
- Try a fixed, no-network client example at `/demo`, or make real API requests from the authenticated dashboard Playground at `/playground`.

The public guide is available at `/docs`. It describes the dashboard workflow, API request/response, scheduled maintenance, and known product gaps.

## Application layout

- `frontend/`: Next.js 15, React 19 and TypeScript application.
- `backend/`: Java 21 Jakarta EE WAR, built with Maven and deployed to WildFly 41.
- Database: PostgreSQL via the `java:jboss/datasources/FeatureFlagsDS` JNDI datasource, with Flyway migrations.

The frontend dashboard uses the backend session for management actions. The evaluation endpoint is intended for app/server integrations and authenticates with a project/environment API key.

## Run locally

See [SETUP-LOCAL.md](./SETUP-LOCAL.md) for prerequisites, local database configuration, run commands, and email setup for password reset.

For the Render Docker deployment, see [DEPLOY-RENDER.md](./DEPLOY-RENDER.md).

For a Hugging Face Docker Space deployment, see [DEPLOY-HUGGINGFACE.md](./DEPLOY-HUGGINGFACE.md).

## API overview

The default local API base URL is `http://localhost:8080/switchboard/api`. Management endpoints below require the authenticated session cookie unless otherwise noted. Include `projectId` when selecting a project explicitly; otherwise supported endpoints use the project selected in the session.

| Area | Routes | Purpose |
| --- | --- | --- |
| Authentication | `POST /auth/register`, `/auth/login`, `/auth/logout`; `GET /auth/me`; `POST /auth/send-reset-code`, `/auth/reset-password` | Account, session, and password reset |
| Projects | `GET/POST /projects`; `POST /projects/{id}/select`, `/projects/{id}/update`; `DELETE /projects/{id}` | Manage and select owned projects |
| Flags | `GET/POST /flags`; `GET /flags/{key}`; `POST /flags/{key}/update`, `/flags/{key}/status`; `DELETE /flags/{key}` | Manage flags and their environment state |
| Targeting rules | `GET/POST /flags/{key}/rules`; `PUT/DELETE /flags/{key}/rules/{ruleId}`; `POST /flags/{key}/rules/{ruleId}/move` | List, add, edit, reorder, and delete per-environment rules |
| API keys | `GET/POST /keys`; `PUT /keys/{id}/status`; `DELETE /keys/{id}` | Create, list, disable/enable, and delete keys |
| History | `GET /history?environment=dev\|prod` | Read flag changes across the user's projects |
| Maintenance | `GET/POST /flags/{key}/maintenance-schedules`; `POST /flags/{key}/maintenance-schedules/{scheduleId}/cancel` | List, schedule, and cancel maintenance windows |
| Evaluation | `POST /evaluate` | Evaluate a flag with `Authorization: Bearer <api-key>` |

Management routes use the authenticated browser session. Routes that accept form fields use URL-encoded bodies; `POST /evaluate` accepts JSON and uses a Bearer API key. See `/docs` for an evaluation example and response schema.

## Current limitations

- Rules currently support case-insensitive exact text matches with an `ON` or `OFF` result. Their priority can be changed; other match operators are not available yet.
- Settings' General and Team access sections are placeholders; team/member management is not implemented.
- API keys can be created, disabled, or deleted, but there is no dedicated rotation endpoint. Create a replacement, update clients, and then disable/delete the old key.
- API key descriptions are not persisted; the key name is saved.
- `/demo` is a static UI example and never calls the API. Use `/playground` for a live evaluation.
- Production datasource credentials are supplied through environment variables; no database password is stored in source.
- The database schema is managed by Flyway migrations; Hibernate validates the schema at application startup.
- Password-reset email currently uses Gmail SMTP and requires `GMAIL_USERNAME` and `GMAIL_APP_PASSWORD`.

## Validation

From `backend/`, run the Maven test suite:

```powershell
.\mvnw.cmd clean test
```

From `frontend/`, type-check and create a production build:

```powershell
npx tsc --noEmit
npm run build
```
