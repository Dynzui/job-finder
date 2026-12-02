---
description: Add a job posting found by hand (Bacolod listings, Facebook posts, JobStreet, referrals)
argument-hint: <pasted job text or a link>
---

Add this job to the finder: $ARGUMENTS

1. If it's a link, open it and read the posting. If the page needs a login or can't be read, ask the user to paste the posting text instead.
2. Extract: `title`, `company`, `location` (default "Bacolod City"), `remote` (true only if the posting says remote/WFH), `salary` (as written, or null), `url` (the link, if any), `sourceName` (e.g. "JobStreet", "Facebook", "Referral"), and `description` (the full posting text, plain).
   Don't guess missing facts — leave them empty.
3. Write those fields as JSON to a temporary file in your scratchpad and run `node scripts/jobs.mjs add <that file>`.
4. Score just this job by following `.claude/commands/score-jobs.md` (it will be the only unscored job, or among a few).
5. Tell the user its score in one line and offer `/tailor <id>`.
