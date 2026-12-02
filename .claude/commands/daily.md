---
description: Daily run — collect new jobs, score them, tailor the best new match
---

1. Run `npm run collect` from the project root and note how many jobs are new.
2. Follow the instructions in `.claude/commands/score-jobs.md` to score everything unscored.
3. Run `node scripts/jobs.mjs top 3`. If the best result scores 80 or more, follow `.claude/commands/tailor.md` for that job id.
4. Report in 3–5 lines: new jobs found, the top matches with scores, and whether an application was tailored. Never send any email or submit any application.
