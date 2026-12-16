# CoreX • Fitness Tracker

## Local setup

Node.js 22.12+ and MongoDB are required. Extract the ZIP and open a terminal in the CoreX folder. Put your existing database configuration and session secret in backend/.env. For a fresh setup, copy backend/.env.example to backend/.env. In Windows PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
npm ci
npm run dev
```

Open http://localhost:5173 in your browser. If backend/.env already exists, skip the copy step. For a production build, use npm run build and npm start. In production, set CLIENT_URL to the deployed origin. The server and database must remain running for reminders.

## Free services and setup links

| Feature | Where to get it and how to set it up |
|---|---|
| Exercise catalogue and videos | The public wger API provides exercise data without an API key. The project includes a copy of 979 English exercises. 92 have licensed clips. Search, filters, and workout names use local data. Training videos play in the detail view. Internet access is required for remote media. [wger API docs](https://wger.readthedocs.io/en/latest/api/api.html) |
| AI diet guide | Install [Ollama](https://ollama.com/download) on the computer/server running CoreX. Run `ollama pull qwen2.5:1.5b` in a terminal. Keep the Ollama app running, or use `ollama serve` to run the service. CoreX calls the model on localhost port 11434. The model runs locally, so no API key or per-request provider fee is required. The initial download requires internet access, disk space, and RAM for inference. [Model](https://ollama.com/library/qwen2.5:1.5b) · [Local API](https://docs.ollama.com/api/chat) |
| Gmail reminder email | Enable [Google 2-Step Verification](https://myaccount.google.com/security). Then create an app password for CoreX using [App passwords](https://myaccount.google.com/apppasswords). This option is available for eligible Google accounts. Gmail sending limits apply. [Google instructions](https://support.google.com/accounts/answer/185833) |
| User accounts and records | Reuse your existing MongoDB URI. For a free Atlas cluster, see the [Atlas free cluster guide](https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/). Create a database user and allow the deployment IP. Put the URI in MONGODB_URI. Account-deletion transactions require a replica set. |
| Profile images (optional) | Reuse your existing Cloudinary settings, or get a cloud name, API key, and secret through the [Cloudinary free plan](https://cloudinary.com/pricing) and copy them into backend/.env. |

OpenAI integration is available when `OPENAI_API_KEY` is configured. MuscleWiki credentials are not used by this version; the exercise catalogue uses the bundled wger data. Your uploaded ZIP contained private credentials. The updated ZIP contains examples only. If you shared the uploaded ZIP with anyone else, replace the shared credentials.

## Vercel deployment

For production project setup and environment variables, see [docs/VERCEL.md](docs/VERCEL.md).

## Backend environment

```dotenv
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=
SESSION_SECRET=
OLLAMA_MODEL=qwen2.5:1.5b
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_REQUIRE_TLS=true
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
SUPPORT_EMAIL=
```

Enter the full Gmail address in SMTP_USER, the app password in SMTP_PASS, and the same Gmail address or a verified alias in SMTP_FROM. SUPPORT_EMAIL is the destination for support tickets. Reminder emails are sent to the signed-in account's address. Restart the backend after changing environment variables. To generate a session secret, use `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

From the project root, run `node backend/scripts/check-local-services.js` to verify the database ping, SMTP authentication, and installed local model. This command does not send email. The SMTP verification result is also shown in the terminal when the server starts.

## Workout reminders

1. In Settings → Preferences, check the timezone and reminder/email preferences.
2. In Log workout, enter a name and select an exercise. Enable “Schedule workout notification & reminder” and choose a future date and local time. To receive an email, select “Also send reminder email” and save the workout.
3. Interacting with the dashboard unlocks audio. The sound button mutes/unmutes it. In an open, active tab, the worker and dashboard check every 5 seconds. Browser autoplay restrictions, suspended tabs, mute settings, and device sleep may prevent sound. When the browser is closed, the server can send email if the server and database are online.
4. After a temporary SMTP failure, the worker retries up to five times with backoff. Scheduled workouts have a 24-hour catch-up window, and recurring reminders have a window covering their local calendar day. Actual delivery after SMTP acceptance depends on Gmail. Check both Inbox and Spam.

## Forms and media

The workout and routine title dropdown contains named sessions and the exercise catalogue. Custom entries are available for exercises, food, portions, and body weight. After selecting foods and quantities, enter calories and macros according to your serving label. In the diet guide, select age, activity, goal, preference, and feet/inches. For decimal weights, choose custom weight. Height is internally converted to cm for backend calculations.

The login background and the Training barbell-curl demonstration are sourced from Goulart via wger. The bundled clip has been resized and re-encoded; the adapted clip is distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Original clip](https://wger.de/media/exercise-video/91/1dc0dbef-ae06-4938-991a-65c24cde5c38.mp4). The reduced-motion preference pauses automatic login playback. Each wger entry retains its source authors and individual licences in backend/data/training.json. Catalogue changes include English selection, normalized fields, and conversion of instructions to plain text. Preserve the original data and media licences when redistributing. Refresh using Python 3.8+ with `python backend/scripts/refresh-training.py` from the project root, then rebuild the frontend and restart the server.

## Local checks

Use `npm run check` for backend syntax and a production build, and `npm test` for the complete backend suite. MongoDB integration tests launch a temporary replica set. In the build environment, the OS blocked the MongoDB binary during startup. HTTP contract tests instead used the existing isolated model harness and a real local SMTP test inbox. Gmail login, actual inbox placement, personal Atlas/Cloudinary account access, and actual local model inference require checks on your configured machine. No personal database records were written during testing.

A local browser run also verified account registration, workout saving, food/portion selectors, conversion of 5 ft 9 in to 175.26 cm, muted inline playback, and scheduled five-note Web Audio playback events. The unit, service, HTTP contract, diet, and training suites passed 38 tests, including SMTP recovery without duplicate in-app notifications. Twenty real-MongoDB integration tests were blocked during replica set startup. The provided Gmail host and port matched the STARTTLS configuration, and app-password spaces are now normalized. The live SMTP hostname could not be resolved from this environment. Private MongoDB and Cloudinary connectivity checks were also blocked here. These results do not establish the validity of personal credentials.

<!-- github-daily-pipeline -->
## Daily maintenance

README verified by the daily repository maintenance pipeline on 2026-12-11.
