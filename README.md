# Job Finder

**Live demo:** https://job-finder-jade-rho.vercel.app (fictional candidate and sample jobs)

A personal job search assistant. It collects junior web developer and IT support jobs that are open to someone in the Philippines (remote, or on-site in Bacolod), scores each one against my profile with Claude, and writes a tailored resume, cover email and interview notes for the ones worth applying to.

It runs for free: the website is a static Next.js app, the job feeds are free public APIs, and the AI work runs in Claude Code on a regular Claude subscription — no paid API key.

## How it works

```
 public job feeds ──► npm run collect ──► data/jobs.json
 (Himalayas, We Work        │  filters by title, seniority,
  Remotely, Working Nomads, │  location; de-duplicates
  Remotive, Remote OK,      │
  Jobicy, Greenhouse,       │
  Ashby, Lever)             ▼
                     Claude Code: /score-jobs ──► data/scores.json
                     Claude Code: /tailor <id> ──► data/applications/<id>/
                                                     resume.md · email.md · notes.md
                              ▼
                     Next.js dashboard (npm run dev)
```

- **Collector** (`scripts/collect.mjs`) — pulls listings, keeps junior-friendly dev and IT support titles, drops senior roles and jobs restricted to other countries (including "worldwide" listings whose title or headquarters line names another region), keeps on-site jobs only in Bacolod/Negros, merges into `data/jobs.json`. Sources and filters live in `scripts/sources.mjs`.
- **Scoring** (`/score-jobs`) — Claude reads `data/profile.md` and each posting's requirement lines and writes a 0–100 score, a verdict, matched skills, gaps and whether the job is actually open to applicants in the Philippines. `scripts/jobs.mjs save-scores` validates every score before saving.
- **Tailoring** (`/tailor <id>`) — Claude rewrites the resume and drafts an email using only facts in the profile. Nothing is ever sent automatically.
- **Manual jobs** (`/add-job <text or link>`) — for Bacolod postings found on JobStreet, Facebook or by referral, which have no public API.
- **Dashboard** — tabs for best matches, saved and applied jobs; application status is kept in the browser's localStorage. Tailored resumes print to PDF from the browser.

## Running it

```sh
npm install
npm run collect          # fetch jobs
```

Then in Claude Code, from this folder:

```
/daily                   # collect, score, tailor the best new match
/score-jobs              # score anything unscored
/tailor <job id>         # tailor one application
/add-job <posting>       # add a job by hand
```

```sh
npm run dev              # dashboard at http://localhost:3000
```

## Privacy

`data/` holds the real profile, jobs and applications and is git-ignored. When it's missing — as on the public deployment — the app shows the fictional sample in `demo-data/`. Set `JOB_FINDER_DEMO=1` to preview the demo locally.

Every listing links back to its original source; applications go through the source site.

## Stack

Next.js 16 (App Router, TypeScript, Tailwind CSS), Node scripts, Claude Code custom commands.
