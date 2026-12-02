---
description: Write a tailored resume, cover email and prep notes for one job
argument-hint: <job id>
---

Tailor an application for job `$ARGUMENTS`. Work from the project root.

1. Read `data/profile.md` in full and run `node scripts/jobs.mjs show $ARGUMENTS`.
2. Create the folder `data/applications/<id>/`, where `<id>` is the job id with any character other than letters, digits, `.`, `_` and `-` replaced by `_`.

**Honesty rule (applies to every file):** use only facts in `data/profile.md`. You may choose, reorder, trim and reword them to match the job's language, but never invent skills, tools, employers, titles, dates, numbers or results, and never claim years of experience the candidate doesn't have. Skip any item still marked TODO. Never put salary on the resume. If an important requirement isn't covered, leave it out of the resume and mention it in notes.md instead.

3. `resume.md` — a one-page resume in Markdown:
   - `# Full Name`, then one line: location · email · phone (· GitHub/portfolio if filled in).
   - `## Summary` — 2–3 lines aimed at this role.
   - `## Skills` — grouped, most relevant to this job first, using the job's own terms where the profile supports them.
   - `## Experience` and `## Projects` — `### Title — Organization` then `*dates*`, then 2–4 bullets each. Put the projects most relevant to this job first; drop ones that don't help. Start bullets with strong verbs.
   - `## Education`.
   - Keep it to what fits on one A4 page (roughly 450 words).
4. `email.md` — a short application email / cover letter:
   ```
   ---
   to: <hiring email if the posting gives one, otherwise leave empty>
   subject: Application: <Job title> — <Full name>
   ---
   ```
   then 120–180 words: one specific line about the company or role, two or three concrete reasons drawn from the profile, a sentence on being a 2026 graduate in the Philippines available for remote work, and a sign-off with name, email and phone. Mention expected salary only if the posting asks applicants to state it — then use the profile's figure for this kind of role (remote or Bacolod on-site). Plain, friendly, no clichés ("I am writing to express…", "passionate", "synergy").
5. `notes.md` — for the candidate only: the job's top requirements and which profile items cover them, the gaps and an honest way to address each in an interview, 3 likely interview questions, and a one-line answer for "What is your expected salary?" using the profile's figure for this kind of role (and how it compares with the posted pay, if any).
6. Tell the user the files are ready at `/jobs/<job id>` in the app and that they should review and send it themselves.
