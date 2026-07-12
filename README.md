# JobAI Automation

A job application dashboard that actually does the automation part: it pulls
in matching jobs on a schedule, scores them against your resume, auto-tailors
your resume + drafts a cover letter for anything that clears your match bar,
and pings you on Telegram - so opening the dashboard means reviewing
ready-to-send applications, not hunting for jobs yourself.

Stack: React + Vite (frontend) · Hono + tRPC (backend) · Drizzle ORM + MySQL (data).

## How the automation works

Every few hours (`DISCOVERY_INTERVAL_HOURS`, default 4), or on-demand via
**Settings → Job Discovery → Run Discovery Now**:

1. **Search** — [Adzuna's job API](https://developer.adzuna.com) is queried for
   every combination of your Target Roles × Target Locations (Settings →
   Job Preferences). Adzuna is the only source wired up here because it's an
   official, ToS-compliant API — scraping LinkedIn/SEEK/Indeed risks getting
   your account banned, so that's deliberately not built in.
2. **Filter** — postings matching your Exclude Keywords are dropped; anything
   already in the database (by Adzuna listing id) is skipped.
3. **Score** — if Auto-Analyze is on, each new job is scored against your
   chosen resume using real Claude/GPT (or the offline heuristic if no AI key
   is set).
4. **Tailor** — if Auto-Tailor is on and the score clears your Match
   Threshold, a tailored resume is generated and saved automatically.
5. **Notify** — if a Telegram bot is configured and Daily Digest is on, you
   get pinged immediately with everything that cleared the threshold that
   run (not held until a fixed time of day — see the note in Settings).

**What's deliberately not automated:** clicking "submit" on the job board
itself. Every ATS is different, most have CAPTCHAs, and their ToS generally
bans bot-submitted applications — that risks your account, not just the one
application. The line here is: everything up to "here's your finished,
tailored application" runs itself; you send it. That's also your last
quality check before a recruiter sees it.

## What this build fixes vs. the original Kimi-generated app

1. **AI features were entirely fake.** `analyzeJob`, `tailorResume`,
   `generateCoverLetter`, and `generateInterviewPrep` never called any AI model
   — they were regex/keyword-matching stubs that ignored the API keys you could
   already enter in Settings. They now call **real Claude (Anthropic) or GPT
   (OpenAI)** using whichever key is configured, falling back to the original
   offline heuristic only when no key is set.
2. **There was no discovery/automation engine.** The schema and Settings UI
   already modeled the whole vision (target roles, locations, salary floor,
   auto-analyze, auto-tailor, daily digest toggles) but nothing ever actually
   searched for jobs or sent a notification. Built the missing engine:
   Adzuna search client, scheduler, auto-scoring/tailoring pipeline, and
   Telegram digest (see above).
3. **Wrong-table bug in `ai-router.ts`.** The resume lookup for 4 AI mutations
   referenced `jobs.id` instead of `resumes.id` (copy-paste artifact) - fixed.
4. **"Sign in with Kimi" was a dead end.** That OAuth flow only works if this
   app is registered on Kimi's own Open Platform. No route actually requires
   login, so Login now skips straight into the dashboard unless real Kimi
   credentials are configured.
5. Added test coverage for the AI service fallback path and Adzuna response
   parsing (`npm test`).

Everything else — the CRUD routers, database schema, and UI — was already
solid: it type-checks (`npm run check`) and builds (`npm run build`) cleanly.

## AI configuration

Two ways to enable real AI, in priority order:
1. **In-app (per-user):** Settings → AI Configuration → paste an Anthropic or
   OpenAI key.
2. **Server-wide fallback:** set `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` in
   your `.env`.

Without either, AI features still work using the offline heuristic — lower
quality, but functional.

## Job discovery configuration

1. Register a free Adzuna account at https://developer.adzuna.com/signup to
   get an `app_id` and `app_key`.
2. In Settings → Job Preferences, set **Target Roles** and **Target
   Locations** (comma-separated — these are the actual search terms sent to
   Adzuna).
3. In Settings → Job Discovery, paste your Adzuna credentials, turn on
   **Enable Automatic Discovery**, and set a Match Threshold.
4. Optional: Settings → Notifications → Telegram, for a ping whenever a
   high-match job is found. Message @BotFather to create a bot and get a
   token; message your bot once, then visit
   `https://api.telegram.org/bot<token>/getUpdates` to find your chat_id.
5. Hit **Run Discovery Now** to test it immediately instead of waiting for
   the schedule.

## Local setup

Requires Node 20+ and a MySQL 8 server.

```bash
npm install
cp .env.example .env   # fill in DATABASE_URL at minimum
npm run db:push        # creates all tables from db/schema.ts
npm run dev             # http://localhost:5173
```

Minimum working `.env`:

```
APP_ID=local-dev
APP_SECRET=<any long random string>
DATABASE_URL=mysql://user:pass@localhost:3306/jobai
```

Leave `VITE_KIMI_AUTH_URL` / `KIMI_AUTH_URL` / `KIMI_OPEN_URL` blank — the app
works fully without them. Add `ANTHROPIC_API_KEY` (or set a key in Settings
once running) to turn on real AI analysis. Set `DISCOVERY_INTERVAL_HOURS` to
change how often auto-discovery runs (default 4).

### Getting a MySQL database

Pick whichever is easiest for you:
- **Local:** `apt install mysql-server` / Docker (`docker run -e MYSQL_ROOT_PASSWORD=... -p 3306:3306 mysql:8`)
- **Hosted:** Railway offers MySQL as a one-click add-on in the same project
  as your app — see the deployment note below.

## Production build

```bash
npm run build    # outputs dist/public (frontend) + dist/boot.js (server)
npm start         # NODE_ENV=production node dist/boot.js
```

Deploy `dist/` + `node_modules` (or run `npm ci --omit=dev` on the host)
anywhere that can run Node and reach your MySQL instance and stay running
24/7 — the scheduler only fires while the process is alive, so a
serverless/cold-start host defeats the automation. Railway, Render, Fly.io,
or a plain VPS all work.

## Useful scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run check` | TypeScript type-check |
| `npm run lint` | ESLint |
| `npm test` | Run test suite (vitest) |
| `npm run db:push` | Push schema changes to the database directly (dev) |
| `npm run db:generate` / `db:migrate` | Generate & run versioned migrations (prod-safer) |

