// Small helper the Claude Code commands use to read and write job data safely.
//
//   node scripts/jobs.mjs unscored [limit]   next unscored jobs, compact
//   node scripts/jobs.mjs show <id>          one job in full
//   node scripts/jobs.mjs save-scores <file> merge a JSON file of scores into data/scores.json
//   node scripts/jobs.mjs add <file>         add a job found by hand (JSON: title, company, description, …)
//   node scripts/jobs.mjs top [n]            best eligible matches without a tailored application
//   node scripts/jobs.mjs stats
//   node scripts/jobs.mjs check-app <id>     style check for a tailored application

import fs from "node:fs";
import path from "node:path";

const DATA = path.resolve(process.env.JOB_DATA_DIR ?? "data");
const read = (f, fallback) => {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8"));
  } catch {
    return fallback;
  }
};
const jobs = read("jobs.json", []);
const scores = read("scores.json", {});
const safeId = (id) => id.replace(/[^a-zA-Z0-9._-]/g, "_");
const tailored = (id) => fs.existsSync(path.join(DATA, "applications", safeId(id)));

const [cmd, arg] = process.argv.slice(2);

// Keeps scoring cheap: the opening of the posting plus the lines that state
// requirements, seniority or location limits — not the whole marketing copy.
const SIGNAL =
  /\b(years?|experience|require|must|proficien|knowledge|familiar|degree|graduate|junior|entry|senior|intern|location|time ?zone|based in|eligib|authori[sz]|countr|citizen|resid|on-?site|hybrid|skills?|stack|python|django|react|typescript|javascript|flutter|node|sql|php|java\b|c#|\.net|aws|english)/i;
function brief(text, max = 1400) {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const out = [lines[0]?.slice(0, 250)];
  for (const l of lines.slice(1)) if (SIGNAL.test(l) && l.length < 400) out.push(l);
  const s = out.join("\n");
  return s.length > max ? s.slice(0, max) + " …" : s;
}

function header(j) {
  return `### ${j.id}\n${j.title} — ${j.company}\nLocation: ${j.location || "(not stated)"} | Salary: ${j.salary ?? "n/a"} | Posted: ${j.postedAt.slice(0, 10)} | Tags: ${j.tags.join(", ")}`;
}

switch (cmd) {
  case "unscored": {
    const list = jobs.filter((j) => !scores[j.id]);
    const limit = Number(arg) || 15;
    console.log(`${list.length} unscored job(s). Showing ${Math.min(limit, list.length)}.\n`);
    for (const j of list.slice(0, limit)) console.log(`${header(j)}\n${brief(j.description)}\n`);
    console.log("(Requirement lines only. Use `show <id>` when a job needs a closer look.)");
    break;
  }
  case "show": {
    const j = jobs.find((x) => x.id === arg);
    if (!j) {
      console.error(`No job with id ${arg}`);
      process.exit(1);
    }
    console.log(`${header(j)}\nApply: ${j.applyUrl}\n\n${j.description}`);
    if (scores[j.id]) console.log(`\nCurrent score: ${JSON.stringify(scores[j.id], null, 2)}`);
    break;
  }
  case "save-scores": {
    const incoming = JSON.parse(fs.readFileSync(arg, "utf8"));
    const ids = new Set(jobs.map((j) => j.id));
    const verdicts = ["strong", "possible", "stretch", "skip"];
    let saved = 0;
    for (const [id, s] of Object.entries(incoming)) {
      const problems = [];
      if (!ids.has(id)) problems.push("unknown job id");
      if (!Number.isInteger(s.score) || s.score < 0 || s.score > 100) problems.push("score must be an integer 0–100");
      if (!verdicts.includes(s.verdict)) problems.push(`verdict must be one of ${verdicts.join("/")}`);
      if (typeof s.summary !== "string" || !s.summary) problems.push("summary missing");
      if (!Array.isArray(s.matched) || !Array.isArray(s.missing)) problems.push("matched/missing must be arrays");
      if (typeof s.eligible !== "boolean") problems.push("eligible must be true/false");
      if (problems.length) {
        console.error(`Skipped ${id}: ${problems.join("; ")}`);
        continue;
      }
      scores[id] = { ...s, scoredAt: new Date().toISOString() };
      saved++;
    }
    fs.writeFileSync(path.join(DATA, "scores.json"), JSON.stringify(scores, null, 2));
    console.log(`Saved ${saved} score(s). ${jobs.filter((j) => !scores[j.id]).length} job(s) still unscored.`);
    break;
  }
  case "add": {
    // Add a job found by hand (e.g. a Bacolod posting on JobStreet or Facebook).
    const j = JSON.parse(fs.readFileSync(arg, "utf8"));
    for (const k of ["title", "company", "description"]) {
      if (!j[k]) {
        console.error(`Missing "${k}"`);
        process.exit(1);
      }
    }
    const slug = `${j.company}-${j.title}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
    const now = new Date().toISOString();
    const job = {
      id: `manual-${slug}`,
      source: "manual",
      sourceName: j.sourceName || "Added by hand",
      title: j.title,
      company: j.company,
      location: j.location || "Bacolod City",
      remote: j.remote ?? false,
      salary: j.salary || null,
      tags: j.tags || [],
      postedAt: j.postedAt || now,
      url: j.url || "",
      applyUrl: j.applyUrl || j.url || "",
      description: j.description,
      firstSeen: now,
      lastSeen: "9999-12-31T00:00:00.000Z", // manual jobs are never auto-removed
    };
    const rest = jobs.filter((x) => x.id !== job.id);
    fs.writeFileSync(path.join(DATA, "jobs.json"), JSON.stringify([job, ...rest], null, 2));
    console.log(`Added ${job.id}`);
    break;
  }
  case "top": {
    const n = Number(arg) || 10;
    const list = jobs
      .filter((j) => scores[j.id]?.eligible && !tailored(j.id))
      .sort((a, b) => scores[b.id].score - scores[a.id].score)
      .slice(0, n);
    for (const j of list) console.log(`${String(scores[j.id].score).padStart(3)}  ${j.id}  ${j.title} — ${j.company}`);
    break;
  }
  case "stats": {
    const s = Object.values(scores);
    console.log(
      `${jobs.length} jobs, ${s.length} scored, ${s.filter((x) => x.eligible && x.score >= 75).length} strong, ` +
        `${jobs.filter((j) => tailored(j.id)).length} tailored`,
    );
    break;
  }
  case "check-app": {
    // Style check for a tailored application: catches the usual "AI-written" tells.
    const dir = path.join(DATA, "applications", safeId(arg ?? ""));
    const problems = [];
    for (const file of ["resume.md", "email.md"]) {
      const f = path.join(dir, file);
      if (!fs.existsSync(f)) {
        problems.push(`${file}: missing`);
        continue;
      }
      const lines = fs.readFileSync(f, "utf8").split(/\r?\n/);
      lines.forEach((line, i) => {
        const at = `${file}:${i + 1}`;
        if (line.includes("—")) problems.push(`${at}: em dash. Use a comma, period or parentheses.`);
        if (file === "email.md") {
          if (/^\s*([-*+]|\d+\.)\s/.test(line)) problems.push(`${at}: list item. Write the email as short paragraphs.`);
          if (/\s–\s/.test(line)) problems.push(`${at}: spaced en dash. Rewrite the sentence.`);
          if (/\*\*|^#/.test(line)) problems.push(`${at}: Markdown formatting. Emails are plain text.`);
        }
        if (file === "resume.md" && /salary|\bPHP\b/i.test(line)) problems.push(`${at}: salary does not belong on the resume.`);
      });
    }
    if (problems.length) {
      console.log(problems.join("\n"));
      process.exit(1);
    }
    console.log("OK");
    break;
  }
  default:
    console.log("Usage: node scripts/jobs.mjs <unscored|show|save-scores|top|stats|check-app> [arg]");
}
