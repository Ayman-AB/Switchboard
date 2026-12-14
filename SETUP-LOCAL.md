# Local development setup

## Prerequisites

- JDK 21
- WildFly 41
- PostgreSQL 17
- Node.js and npm

## Backend

The backend is a Jakarta EE WAR. The persistence unit expects the JNDI datasource `java:app/jdbc/featureflags`; the current `DatabaseConfig` declares a local PostgreSQL datasource for development. Ensure PostgreSQL is running and that its local database configuration matches `backend/src/main/java/com/switchboard/config/DatabaseConfig.java`.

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
- The current datasource definition is for local development. Replace the source-defined local configuration with securely managed datasource settings before shared or production deployment.
- The backend uses Hibernate schema update for development. Back up local data before changing entities or resetting the database.
- See [README.md](./README.md) for the API overview and [the in-app guide](./frontend/app/docs/page.tsx) for feature and API usage details.
