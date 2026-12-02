---
description: Score every unscored job in data/jobs.json against data/profile.md
---

Score new jobs for the candidate. Work from the project root.

1. Read `data/profile.md` in full. It is the only source of truth about the candidate.
2. Run `node scripts/jobs.mjs unscored 15` to get the next batch.
3. For each job, decide:
   - `eligible` — false if the posting is restricted to countries/regions that exclude the Philippines, requires work authorization the candidate doesn't have, or requires being on-site somewhere other than Bacolod. Remote "worldwide", "APAC" or explicitly Philippines → true. If the posting says nothing restrictive, true.
   - The candidate targets both web/software development and IT support roles (see Targets in the profile); score either kind on equal terms. Customer service, sales or voice-account roles with no technical work are not a fit (score below 40).
   - `score` (integer 0–100) — how likely this candidate is to get an interview:
     - 85–100: entry-level/junior/graduate role, most required skills appear in the profile.
     - 70–84: realistic — a few gaps, or asks for ~1–2 years that the projects and client work can stand in for.
     - 50–69: stretch — mid-level, or several core skills missing.
     - below 50: asks for 3+ years, senior scope, or a different field.
   - `verdict` — `strong` (≥75 and eligible), `possible` (60–74), `stretch` (45–59), `skip` (<45 or not eligible).
   - `summary` — 1–2 plain sentences a fresh graduate would find useful: why it fits or not, and the biggest gap.
   - Pay: if the posting states pay below the candidate's expected salary (see Targets), say so in the `summary` (e.g. "Pays about 15k PHP/month, below your 20k target."), but do not lower the score or mark it ineligible for that reason.
   - `matched` — up to 6 short skill/requirement names the profile actually backs up.
   - `missing` — up to 4 important requirements the profile lacks.
   Never credit a skill that isn't in the profile. Be honest; a low score is useful.
4. Write the batch as one JSON object `{ "<job id>": { "score", "verdict", "summary", "matched", "missing", "eligible" } }` to a temporary file in your scratchpad (not in the project), then run `node scripts/jobs.mjs save-scores <that file>`. Fix and resave anything it reports as skipped.
5. Repeat from step 2 until nothing is unscored.
6. Finish with `node scripts/jobs.mjs top 5` and report the top matches in a short list with their scores. Suggest `/tailor <id>` for the best one.
