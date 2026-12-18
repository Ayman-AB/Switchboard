# Deploy with Hugging Face Spaces

This repository is configured as a Docker Space. The root `Dockerfile` builds
the Java 21/WildFly backend, and the Space exposes port 8080. The backend needs
an external PostgreSQL database; the Space filesystem is not a database.

## Create the Space

1. Create a Space and select **Docker** as its SDK.
2. From the repository root, authenticate with the Hugging Face CLI and upload
   the project files. The root `.gitignore` keeps local build output and `.env`
   files out of the upload:

   ```powershell
   hf auth login
   hf upload <HF_USERNAME>/<SPACE_NAME> . --repo-type space
   ```

   Replace the placeholders with your Hugging Face username and Space name.
   Keep the root `Dockerfile` and the `sdk: docker` / `app_port: 8080` metadata
   at the top of `README.md`.
3. In Space **Settings → Variables and secrets**, add the database variables
   below. Use the external connection details from a hosted PostgreSQL provider
   such as Neon.

| Name | Value |
| --- | --- |
| `DB_HOST` | Database hostname |
| `DB_PORT` | Database port (usually `5432`) |
| `DB_NAME` | Database name |
| `DB_USER` | Database username |
| `DB_PASSWORD` | Database password; save as a Space secret |
| `DB_SSL_MODE` | `require` |
| `CORS_ALLOWED_ORIGINS` | Exact frontend origin, without a trailing slash |

For a new empty database, leave `FLYWAY_BASELINE_ON_MIGRATE` unset. Set it to
`true` only when connecting to an existing database whose schema already
matches this application. The backend runs pending Flyway migrations at
startup.

## Connect the Vercel frontend

The dashboard uses session cookies. Configure the frontend to call its own
origin, then let Next.js proxy API requests to the Space. In Vercel's
environment settings, set:

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | `/switchboard/api` |
| `SWITCHBOARD_BACKEND_URL` | The Space origin, e.g. `https://username-switchboard.hf.space` |

Set `CORS_ALLOWED_ORIGINS` on the Space to the frontend's exact Vercel origin,
for example `https://switchboard.vercel.app`. Redeploy the frontend after
setting its variables; `NEXT_PUBLIC_API_URL` is used during the build.

Optional: add `GMAIL_USERNAME` and `GMAIL_APP_PASSWORD` as Space secrets if
password-reset email is needed.

## Notes

- The Space may sleep while idle, and the first request after a pause can be
  slower. Neon Free also scales its database compute to zero after inactivity.
- Use the database provider's external hostname; private/internal database
  addresses generally cannot be reached from a Space.
- Free tiers are suitable for demos and testing, not availability guarantees.
- See the [Hugging Face Docker Spaces documentation](https://huggingface.co/docs/hub/spaces-sdks-docker)
  and [Neon pricing](https://neon.com/pricing) for current limits.
