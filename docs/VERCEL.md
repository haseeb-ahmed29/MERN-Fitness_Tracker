# Deploy CoreX on Vercel

CoreX uses Vercel Services in one project: an Express backend rooted at `backend/` and a Vite frontend rooted at `frontend/`. They share one deployment domain. This keeps the API and React app on the same origin, preserving the existing session cookie and CSRF flow without cross-site cookie settings.

## Vercel project settings

- Import `https://github.com/haseeb-ahmed29/MERN-Fitness_Tracker`.
- Set the Vercel framework preset to **Services** and keep the project root at `./`.
- The root `vercel.json` builds the backend service with `backend/src/vercelHandler.js`, builds the frontend with `npm run build` into `frontend/dist`, sends `/api/*` to Express, and sends other routes to the Vite SPA fallback.
- Deploy the production branch after adding the environment variables below. Vercel registers the reminder cron from `vercel.json` on production deployments.

## Environment variables

Add these to the Vercel project for **Production**. Add them to Preview only if preview deployments should connect to the live database and services.

Required for the backend:

| Name | Value |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas connection string; URL-encode special characters in the password and allow Vercel access in Atlas Network Access. |
| `SESSION_SECRET` | A unique random value of at least 32 characters. |
| `CLIENT_URL` | The exact public frontend origin, for example `https://your-project.vercel.app` (no trailing slash). |
| `CRON_SECRET` | A unique long random secret used to authorize the scheduled reminder endpoint. |

Optional backend integrations:

| Name | Purpose |
| --- | --- |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image uploads. Keep all three values server-side. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_REQUIRE_TLS`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Email and email reminders. For Gmail, use an app password. |
| `SUPPORT_EMAIL` | Destination for support messages. |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Optional nutrition guidance through OpenAI. |
| `OLLAMA_URL`, `OLLAMA_MODEL` | Local Ollama integration; a local Ollama service is not available to Vercel functions unless separately hosted. |

Set `VITE_API_BASE` to `/api` if overriding its default. It is a browser-visible build setting, not a secret. `API_PROXY_TARGET` is only for local Vite development and should not be set on Vercel. `NODE_ENV` and `PORT` are managed by Vercel and do not need manual values.

The project uses the bundled wger training catalogue; it does not read a `MUSCLEWIKI_API_KEY`. Do not add credentials for integrations the code does not use. `SEED_EMAIL`, `SEED_PASSWORD`, and `SEED_USERNAME` are only for the local seed script and should not be configured in production.

## Reminders and runtime notes

Vercel functions do not keep the `backend/src/server.js` interval worker alive. The configured production cron calls `/api/cron/reminders` once per minute. Set `CRON_SECRET`; requests fail closed when it is missing or does not match. The reminder service uses atomic database claims so overlapping invocations do not send a reminder twice. Configure SMTP too if reminder emails are wanted. Cron timing and delivery should be checked in Vercel after deployment.

`GET /api/health` reports whether the API function can reach MongoDB. It does not validate credentials for optional integrations. Test registration, sessions, uploads, AI, and real email delivery against the user's own service accounts after configuration; no live account checks are implied by this guide.

## Local setup

Keep using `backend/.env` and `frontend/.env` locally. Copy the tracked `.env.example` files to those names and fill in local values. Local reminder polling continues to use the backend process worker. Never commit the local files.
