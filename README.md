# JobAI Automation

A single-user job application dashboard: track jobs, applications, and resumes,
and use AI to analyze resume/job fit, tailor resumes, write cover letters, and
generate interview prep.

Stack: React + Vite (frontend) · Hono + tRPC (backend) · Drizzle ORM + MySQL (data).

## What this build fixes vs. the original Kimi-generated app

1. **AI features were entirely fake.** `analyzeJob`, `tailorResume`,
   `generateCoverLetter`, and `generateInterviewPrep` never called any AI model
   — they were regex/keyword-matching stubs that ignored the API keys you could
   already enter in Settings. They now call **real Claude (Anthropic) or GPT
   (OpenAI)** using whichever key is configured, and fall back to the original
   offline heuristic only when no key is set (so the app still works with zero
   configuration).
2. **Wrong-table bug in `ai-router.ts`.** The resume lookup for `analyzeJob`,
   `tailorResume`, `generateCoverLetter`, and `generateInterviewPrep` referenced
   `jobs.id` instead of `resumes.id` (copy-paste artifact). It happened to
   return correct results today only because both tables' id columns share the
   same underlying column name — fixed to reference the right table explicitly.
3. **"Sign in with Kimi" was a dead end.** The app was scaffolded on Kimi's
   platform-specific OAuth, which only works if this app is registered on
   Kimi's Open Platform (you don't have those credentials). No route in the
   app actually requires login, so this was mostly cosmetic — the Login page
   now skips straight to the dashboard unless real Kimi credentials are
   configured via env vars.
4. Added a small smoke-test suite for the AI service fallback path
   (`api/services/ai-service.test.ts`).

Everything else — the CRUD routers, database schema, and UI — was already
solid: it type-checks cleanly (`npm run check`) and builds cleanly
(`npm run build`).

## AI configuration

Two ways to enable real AI, in priority order:

1. **In-app (per-user):** Settings → AI Configuration → paste an Anthropic or
   OpenAI key. Stored in the `user_settings` table.
2. **Server-wide fallback:** set `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` in
   your `.env`. Used automatically if no key is set in Settings.

If neither is present, AI features still work using the offline heuristic
(keyword matching, template text) — lower quality, but functional.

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
once running) to turn on real AI analysis.

### Getting a MySQL database

Pick whichever is easiest for you:
- **Local:** `apt install mysql-server` / Docker (`docker run -e MYSQL_ROOT_PASSWORD=... -p 3306:3306 mysql:8`)
- **Hosted free tier:** PlanetScale, Railway, or Aiven all offer MySQL you can
  point `DATABASE_URL` at directly — no code changes needed.

## Production build

```bash
npm run build    # outputs dist/public (frontend) + dist/boot.js (server)
npm start         # NODE_ENV=production node dist/boot.js
```

Deploy `dist/` + `node_modules` (or run `npm ci --omit=dev` on the host)
anywhere that can run Node and reach your MySQL instance — Railway, Render,
Fly.io, or a plain VPS all work.

## Useful scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run check` | TypeScript type-check |
| `npm run lint` | ESLint |
| `npm test` | Run test suite (vitest) |
| `npm run db:push` | Push schema changes to the database directly (dev) |
| `npm run db:generate` / `db:migrate` | Generate & run versioned migrations (prod-safer) |
