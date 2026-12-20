# Local development setup

## Prerequisites

- JDK 21
- WildFly 41
- PostgreSQL 17
- Node.js and npm

## Backend

The backend is a Jakarta EE WAR. The persistence unit expects the JNDI datasource `java:jboss/datasources/FeatureFlagsDS`. From `backend/`, download the PostgreSQL driver JAR and install it as a WildFly module:

```powershell
.\mvnw.cmd -DskipTests package dependency:copy-dependencies -DincludeArtifactIds=postgresql -DincludeScope=provided -DoutputDirectory=target/postgresql-driver
$moduleDir = Join-Path $env:WILDFLY_HOME 'modules\org\postgresql\main'
New-Item -ItemType Directory -Force $moduleDir
Copy-Item 'target\postgresql-driver\postgresql-42.7.7.jar' (Join-Path $moduleDir 'postgresql.jar')
Copy-Item 'config\postgresql-module.xml' (Join-Path $moduleDir 'module.xml')
```

Set `DB_JDBC_URL`, `DB_USER`, and `DB_PASSWORD` in the WildFly process environment, then run `config/configure-datasource.cli` once against the local WildFly installation to create the datasource.

The database schema is defined in `backend/src/main/resources/db/migration/V1__initial_schema.sql`; apply it to a new local database before starting the application. Hibernate validates the schema at startup and does not create or update tables.

From the repository root, build and run the backend tests:

```powershell
Set-Location backend
.\mvnw.cmd clean test
```

To package and deploy to a locally running WildFly instance:

```powershell
.\mvnw.cmd clean package wildfly:deploy
```

The API is available at `http://localhost:8080/switchboard/api` with the default local WildFly deployment.

## Frontend

Set the backend target and same-origin API path in `frontend/.env.local`:

```dotenv
BACKEND_URL=http://localhost:8080/switchboard/api
NEXT_PUBLIC_API_URL=/switchboard/api
```

To run the local frontend against the deployed Azure backend, set `BACKEND_URL` to its API base URL instead. Next.js proxies API requests through the frontend origin so browser session cookies work across deployments.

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
- Keep database credentials in environment variables; never commit them.
- For Azure deployment, follow the Container Apps section in [README.md](./README.md).
- See [README.md](./README.md) for the API overview and [the in-app guide](./frontend/app/docs/page.tsx) for feature and API usage details.
