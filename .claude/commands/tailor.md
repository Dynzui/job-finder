---
description: Write a tailored resume, cover email and prep notes for one job
argument-hint: <job id>
---

Tailor an application for job `$ARGUMENTS`. Work from the project root.

1. Read `data/profile.md` in full and run `node scripts/jobs.mjs show $ARGUMENTS`.
2. Create the folder `data/applications/<id>/`, where `<id>` is the job id with any character other than letters, digits, `.`, `_` and `-` replaced by `_`.

**Honesty rule (applies to every file):** use only facts in `data/profile.md`. You may choose, reorder, trim and reword them to match the job's language, but never invent skills, tools, employers, titles, dates, numbers or results, and never claim years of experience the candidate doesn't have. Skip any item still marked TODO. Never put salary on the resume. If an important requirement isn't covered, leave it out of the resume and mention it in notes.md instead.

**Writing style (resume and email):** write like a person, not a template. No em dashes (—) anywhere; use a comma, a period or parentheses instead. En dashes only inside date ranges (2025–2026). Plain words, varied sentence length, contractions are fine in the email.

3. `resume.md`: a one-page resume in Markdown, in exactly this shape (the app lays it out from these patterns):
   ```
   # Full Name

   City, Country · email · phone · [github.com/user](https://github.com/user)

   ## Summary
   Two or three lines aimed at this role.

   ## Skills
   - **Group:** item, item, item

   ## Projects
   ### Project Name
   *Tech, Tech, Tech*
   - Bullet

   ## Experience
   ### Role, Organization
   *2025–2026*
   - Bullet

   ## Education
   ### BS Computer Science, University
   *2022–2026 · Dean's Lister*
   ```
   - The italic line straight after each `###` heading is shown right-aligned on the same row, so keep it short (dates, or 2–4 technologies) and keep the whole line in one pair of `*`.
   - Summary: two or three plain sentences that read well aloud. Say who the candidate is, point to one concrete thing they built that fits this job, and say what role they want. No subject-less fragments ("Uses X, integrates Y, and writes Z."), no strings of adjectives, no "I" or "my", no graduation year or honors (those belong in Education), no "Available for…" line, no "results-driven", "detail-oriented" or similar.
   - Skills: 3–5 groups, most relevant to this job first, using the job's own terms where the profile supports them.
   - Projects and Experience: 1–3 bullets each, starting with a strong verb, each one line or two at most. Put whichever section and items matter most for this job first; drop items that don't help. Link a project's live demo or code when the profile gives one.
   - Keep it to one A4 page (roughly 400–450 words).
4. `email.md`: a short application email, plain text only:
   ```
   ---
   to: <hiring email if the posting gives one, otherwise leave empty>
   subject: <Job title> application, <Full name>
   ---
   ```
   then 110–170 words in 3 or 4 short paragraphs. **No bullet points, no numbered lists, no bold, no headings.**
   - Open with "Hi <team or name>," and one specific sentence about why this company or role, in your own words (not a summary of the posting).
   - One or two paragraphs that weave the two or three strongest matches from the profile into normal sentences, with concrete details (what was built, with what).
   - One sentence on being a 2026 graduate in Bacolod, Philippines, available for remote work (or on-site, for Bacolod jobs).
   - Close simply ("Thanks for reading. I'd be glad to talk." or similar), then name, email and phone on separate lines.
   - Mention expected salary only if the posting asks applicants to state it, using the profile's figure for this kind of role (remote or Bacolod on-site).
   - Avoid stock phrases: "I am writing to express", "passionate", "I am excited to", "caught my eye", "A few things I would bring", "leverage", "synergy", "proven track record".
5. `notes.md`: for the candidate only: the job's top requirements and which profile items cover them, the gaps and an honest way to address each in an interview, 3 likely interview questions, and a one-line answer for "What is your expected salary?" using the profile's figure for this kind of role (and how it compares with the posted pay, if any).
6. Run `node scripts/jobs.mjs check-app $ARGUMENTS` and fix everything it reports until it prints OK.
7. Tell the user the files are ready at `/jobs/<job id>` in the app and that they should review and send it themselves.
