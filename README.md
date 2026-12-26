# SkillSync AI

Education meets industry. Explore how an employer's requirements affect a university curriculum, a student's career plan and the skills employers need. The dashboard opens without registration.

[Open SkillSync AI](https://skillsync-ai-mut.vercel.app) · [Run the two-minute demo](DEMO.md)

## Run locally

Use Node.js 22 or 24 and npm.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). No credentials are needed for the local demo. Check the release with `npm run check && npm run lint && npm test && npm run build`. Use `npm start` to serve that build.

## Optional services

Copy `.env.example` to `.env.local` for development. Never commit the filled file.

- **Groq** — Configure server-only `GROQ_API_KEY` and optionally `GROQ_MODEL` (default `openai/gpt-oss-20b`). Coaching, roadmaps, extraction and curriculum advice use the Next.js advisor route. Missing credentials or failed requests trigger labeled local analysis. AI inputs may go to Groq. Use only fictional information.
- **Supabase** — In a dedicated project, enable anonymous sign-ins and run [001_skillsync.sql](supabase/migrations/001_skillsync.sql) once in the SQL editor. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` also works). The migration creates one JSON workspace per authenticated user with owner-only row-level security and enables Realtime if the publication exists. Never supply a service role key. Without a connection, changes stay in the browser.
- **Vercel** — Import the repository as a Next.js project, set optional environment variables in Project Settings, and deploy. Redeploy after changing environment settings. Alternatively run `npm run deploy` with a signed-in Vercel CLI installed and the intended project linked.

## Architecture and limits

The Next.js App Router shell in `app/page.tsx` shares state across three demo views. `lib/data.ts` defines synthetic Dhaka university records and Zod schemas. `lib/engine.ts` computes weighted matches, projections and graduate statistics. `lib/storage.ts` validates versioned snapshots and manages optional cloud sync.

**Refresh market data** fetches software jobs through the [Remotive public API](https://github.com/remotive-com/remote-jobs-api). Remotive delays postings by 24 hours and the app caches the feed for six hours. External listings link to the original source and stay outside weighted scores because their target skill levels are unknown. Failed refreshes preserve saved results.

Workspace switching is demo navigation. Use synthetic records only. The public demo has no institution-wide permissions or verified credentials. Server throttling is per instance. Production use with personal data requires access controls, privacy review and shared rate limiting.
