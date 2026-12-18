# Local development setup

## Prerequisites

- JDK 21
- WildFly 41 (when running the WAR outside Docker)
- PostgreSQL 17
- Node.js and npm

## Backend

The backend is a Jakarta EE WAR. Its persistence unit uses the WildFly-managed
JNDI datasource `java:jboss/datasources/FeatureFlagsDS`. Database credentials
are supplied by environment variables and are not stored in source.

From the repository root, build and run the backend tests:

```powershell
Set-Location backend
.\mvnw.cmd clean test
```

For a fresh local PostgreSQL database, apply the initial schema migration:

```powershell
psql -d switchboard -f .\src\main\resources\db\migration\V1__initial_schema.sql
```

When running the WAR directly in WildFly, configure the PostgreSQL driver and
the `FeatureFlagsDS` datasource in WildFly, then deploy the WAR. For a container
deployment with migrations and datasource configuration handled automatically,
follow [DEPLOY-RENDER.md](./DEPLOY-RENDER.md).

The API base URL is `http://localhost:8080/switchboard/api`; the health endpoint
is `/health`.

## Frontend

Set the backend URL in `frontend/.env.local`:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:8080/switchboard/api
```

Then start the development server:

```powershell
Set-Location frontend
npm install
npm run dev
```

Open the URL printed by Next.js (normally `http://localhost:3000`).

## Password-reset email

Password reset sends email through Gmail SMTP. Set `GMAIL_USERNAME` and `GMAIL_APP_PASSWORD` in the backend process environment before using that flow. The application cannot send reset codes without these values.

## Notes

- The public `/demo` page is a static example; it does not call the backend. Use the signed-in dashboard `/playground` for a real `POST /evaluate` request.
- Use Dev keys for local tests. Keep API keys and database credentials out of client-side code and source control.
- Hibernate validates the schema at startup. Apply Flyway migrations before deploying updated entities.
- Do not commit local `.env` files, API keys, or database credentials.
- See [README.md](./README.md) for the API overview and [the in-app guide](./frontend/app/docs/page.tsx) for feature and API usage details.
