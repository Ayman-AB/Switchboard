# Deploy the backend to Render

The backend Docker image runs WildFly 41 on Java 21. It applies pending Flyway
migrations before starting the application and listens on Render's `PORT` (8080
when run locally).

## Create the Render services

1. Create a PostgreSQL database in Render. Use its **internal** connection
   details for a web service in the same region.
2. Create a Web Service from this repository and select **Docker**.
3. Set the Dockerfile path to `backend/Dockerfile`, the Docker context to
   `backend/`, and the health check path to `/switchboard/api/health`.
4. Add the environment variables below to the web service. Keep passwords and
   other secrets in Render's environment settings, not in the repository.

| Variable | Value |
| --- | --- |
| `DB_HOST` | Internal PostgreSQL hostname |
| `DB_PORT` | Internal PostgreSQL port |
| `DB_NAME` | PostgreSQL database name |
| `DB_USER` | PostgreSQL username |
| `DB_PASSWORD` | PostgreSQL password |
| `DB_SSL_MODE` | `require` |
| `CORS_ALLOWED_ORIGINS` | Exact frontend origin, e.g. `https://app.example.com` |

`PORT` is supplied by Render. Do not set it unless you have a specific reason.
The application health endpoint is `https://<backend-host>/switchboard/api/health`.

## Frontend and cookies

Set `NEXT_PUBLIC_API_URL` in the frontend's build environment to
`https://<backend-host>/switchboard/api`, then rebuild and redeploy the
frontend. The origin in `CORS_ALLOWED_ORIGINS` must exactly match the frontend
origin, including the scheme and any non-default port. Multiple origins can be
comma-separated.

The dashboard uses credentialed browser sessions. For reliable browser cookie
behavior, use frontend and API custom domains under the same site, for example
`app.example.com` and `api.example.com`. If the frontend is hosted on a
different site, browser third-party-cookie restrictions may prevent sessions
from working even when CORS is configured correctly.

## Email (optional)

Password-reset email requires `GMAIL_USERNAME` and `GMAIL_APP_PASSWORD`.
Configure these as secrets in Render if the password-reset flow will be used.
The backend can start without them, but email sending will report a clear
configuration error.

## Database migrations

New, empty databases are initialized automatically from
`backend/src/main/resources/db/migration/`. Add future schema changes as new
Flyway migrations; do not edit an already-applied migration. Hibernate checks
that the migrated schema matches the entities and fails deployment if it does
not.

For a database that already contains the complete schema created by the old
Hibernate `update` setting, set `FLYWAY_BASELINE_ON_MIGRATE=true` for the first
deployment. Flyway will record the existing schema as version 1 and apply only
later migrations. Remove that variable after the first successful deployment.
Only do this after confirming the existing schema matches the current
application; it does not repair a partial or incompatible schema.

## Local image

From `backend/`, build the image with `docker build -t switchboard-backend .`.
Run it with the database environment variables above, plus
`DB_SSL_MODE=disable` for a local PostgreSQL instance and
`CORS_ALLOWED_ORIGINS=http://localhost:3000`.
