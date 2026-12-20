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
- `backend/`: Java 21 Jakarta EE WAR, built with Maven and deployed to WildFly.
- Database: PostgreSQL via the `java:jboss/datasources/FeatureFlagsDS` JNDI datasource.

The frontend dashboard uses the backend session for management actions. The evaluation endpoint is intended for app/server integrations and authenticates with a project/environment API key.

## Deploy the backend to Azure Container Apps

The backend is packaged as a WildFly 41 container and connects to an external Neon PostgreSQL database.

1. Run `backend/src/main/resources/db/migration/V1__initial_schema.sql` once in the Neon SQL Editor on a new, empty database.
2. Build the image from the `backend/` directory, then tag and push it to a container registry your Container App can access:

   ```powershell
   Set-Location backend
   docker build -t switchboard-backend:latest .
   $registry = "YOUR_REGISTRY"
   docker tag switchboard-backend:latest "$registry/switchboard-backend:latest"
   docker push "$registry/switchboard-backend:latest"
   ```

3. Configure the Container App with ingress on port `8080`, and set these environment variables using Container Apps secrets for the sensitive values:
   - `DB_JDBC_URL` — Neon JDBC URL, for example `jdbc:postgresql://<host>/<database>?sslmode=require`
   - `DB_USER`
   - `DB_PASSWORD`
   - `CORS_ALLOWED_ORIGINS` — comma-separated exact browser origins; defaults to `http://localhost:3000`
   - `GMAIL_USERNAME` and `GMAIL_APP_PASSWORD` — optional, needed for password-reset email
4. Configure the HTTP health probe at `/switchboard/api/health`. Keep the Container App maximum replicas at one while sessions are stored in memory.

`backend/.env.example` lists the expected variable names. Do not put real credentials in the repository or container image.

## Run locally

See [SETUP-LOCAL.md](./SETUP-LOCAL.md) for prerequisites, local database configuration, run commands, and email setup for password reset.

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
- Hibernate validates the schema at startup. Apply the versioned SQL migration before starting the backend against an empty database.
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
