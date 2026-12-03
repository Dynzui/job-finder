// Collects junior-friendly, remote-from-the-Philippines dev jobs from free public
// job feeds and merges them into data/jobs.json. No AI, no API keys.
//
//   npm run collect
//
// Scoring and tailoring happen afterwards in Claude Code (see .claude/commands).

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  ashbyBoards,
  greenhouseBoards,
  leverBoards,
  locationAllow,
  maxAgeDays,
  onsiteAllow,
  titleExclude,
  titleInclude,
  titleRegionExclude,
  wwrCategories,
} from "./sources.mjs";

const DATA_DIR = path.resolve(process.env.JOB_DATA_DIR ?? "data");
const JOBS_FILE = path.join(DATA_DIR, "jobs.json");
const UA = "personal-job-finder/0.1 (non-commercial, links back to sources)";
const DROP_AFTER_DAYS = 21; // forget jobs no feed has listed for this long

// ---------- helpers ----------

async function getText(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(120_000) });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.text();
}

async function getJson(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "application/json" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", hellip: "…", bull: "•" };

function decodeEntities(s) {
  return s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

export function htmlToText(html = "") {
  let s = decodeEntities(html); // Greenhouse double-encodes its HTML
  s = s
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<li[^>]*>/gi, "\n- ")
    .replace(/<\/(p|div|h[1-6]|ul|ol|li|tr)>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "");
  s = decodeEntities(s);
  return s
    .replace(/[ \t ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const daysAgo = (iso) => (Date.now() - new Date(iso).getTime()) / 86_400_000;

function looksRemote(location, extra = "") {
  return /remote|anywhere|worldwide|home[- ]based|distributed/i.test(`${location} ${extra}`);
}

function keep(job) {
  if (!titleInclude.test(job.title) || titleExclude.test(job.title) || titleRegionExclude.test(job.title)) return false;
  if (job.postedAt && daysAgo(job.postedAt) > maxAgeDays) return false;
  if (!job.remote) return onsiteAllow.test(job.location);
  const loc = job.location.trim();
  // "U.S. Remote" or "Canada - Remote" ends in "Remote" but isn't open to you.
  if (titleRegionExclude.test(loc) && !/philippines|apac|asia|worldwide|anywhere/i.test(loc)) return false;
  return loc === "" || locationAllow.test(loc);
}

// ---------- sources ----------
// Each returns a list of normalized jobs:
// { id, source, sourceName, title, company, location, remote, salary, tags,
//   postedAt, url, applyUrl, description }

async function remotive() {
  const d = await getJson("https://remotive.com/api/remote-jobs?category=software-dev");
  return d.jobs.map((j) => ({
    id: `remotive-${j.id}`,
    source: "remotive",
    sourceName: "Remotive",
    title: j.title,
    company: j.company_name,
    location: j.candidate_required_location ?? "",
    remote: true,
    salary: j.salary || null,
    tags: j.tags ?? [],
    postedAt: new Date(j.publication_date + "Z").toISOString(),
    url: j.url,
    applyUrl: j.url,
    description: htmlToText(j.description),
  }));
}

async function remoteOk() {
  const d = await getJson("https://remoteok.com/api");
  return d
    .filter((j) => j.id && j.position)
    .map((j) => ({
      id: `remoteok-${j.id}`,
      source: "remoteok",
      sourceName: "Remote OK",
      title: decodeEntities(j.position),
      company: decodeEntities(j.company ?? ""),
      location: j.location ?? "",
      remote: true,
      salary: j.salary_min ? `$${j.salary_min.toLocaleString()}–$${(j.salary_max || j.salary_min).toLocaleString()}/yr` : null,
      tags: j.tags ?? [],
      postedAt: j.date,
      url: j.url,
      applyUrl: j.url, // Remote OK asks that applications go through its page
      description: htmlToText(j.description),
    }));
}

async function jobicy() {
  const jobs = [];
  for (const industry of ["dev", "technical-support"]) {
    const d = await getJson(`https://jobicy.com/api/jobs?count=100&industry=${industry}&geo=philippines`);
    jobs.push(...(d.jobs ?? []));
  }
  return jobs.map((j) => ({
    id: `jobicy-${j.id}`,
    source: "jobicy",
    sourceName: "Jobicy",
    title: decodeEntities(j.jobTitle),
    company: decodeEntities(j.companyName),
    location: j.jobGeo ?? "",
    remote: true,
    salary: j.salaryMin ? `${j.salaryCurrency ?? ""} ${Number(j.salaryMin).toLocaleString()}–${Number(j.salaryMax || j.salaryMin).toLocaleString()} ${j.salaryPeriod ?? ""}`.trim() : null,
    tags: [...(j.jobLevelSlugs ?? []), ...(j.jobTypeSlugs ?? [])],
    postedAt: j.pubDate,
    url: j.url,
    applyUrl: j.url,
    description: htmlToText(j.jobDescription),
    // Jobicy already filtered to jobs open to the Philippines
    location_ok: true,
  }));
}

async function himalayas() {
  // Search already limited to jobs open to people in the Philippines.
  const queries = ["developer", "software engineer", "junior", "web", "IT support", "technical support", "help desk"];
  const seen = new Map();
  for (const q of queries) {
    for (let page = 1; page <= 3; page++) {
      const d = await getJson(
        `https://himalayas.app/jobs/api/search?country=Philippines&q=${encodeURIComponent(q)}&page=${page}`,
      );
      for (const j of d.jobs ?? []) seen.set(j.guid, j);
      if ((d.jobs ?? []).length < 20) break;
    }
  }
  return [...seen.values()]
    .filter((j) => !(j.seniority?.length && j.seniority.every((s) => /senior|executive|director|manager/i.test(s))))
    .map((j) => ({
      id: `himalayas-${j.guid.split("/").pop()}`,
      source: "himalayas",
      sourceName: "Himalayas",
      title: decodeEntities(j.title),
      company: decodeEntities(j.companyName),
      location: j.locationRestrictions?.length ? (j.locationRestrictions.length > 6 ? "Many countries incl. Philippines" : j.locationRestrictions.join(", ")) : "Worldwide",
      remote: true,
      salary: j.minSalary ? `${j.currency ?? ""} ${Number(j.minSalary).toLocaleString()}–${Number(j.maxSalary || j.minSalary).toLocaleString()} ${j.salaryPeriod ?? ""}`.trim() : null,
      tags: [...(j.seniority ?? []), j.employmentType].filter(Boolean),
      postedAt: new Date(Number(j.pubDate) * 1000).toISOString(),
      url: j.guid,
      applyUrl: j.applicationLink ?? j.guid,
      description: htmlToText(j.description),
      location_ok: true,
    }));
}

async function weWorkRemotely() {
  // Public RSS feeds, one per category. Item titles are "Company: Job title".
  const jobs = new Map();
  const feeds = await Promise.all(wwrCategories.map((c) => getText(`https://weworkremotely.com/categories/${c}.rss`)));
  for (const xml of feeds) {
    for (const item of xml.split("<item>").slice(1)) {
      const tag = (t) => item.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`))?.[1]?.trim() ?? "";
      const link = tag("link");
      const full = decodeEntities(tag("title"));
      const i = full.indexOf(": ");
      if (!link || i < 0) continue;
      const region = decodeEntities(tag("region"));
      const country = decodeEntities(tag("country")).replace(/^\P{L}+/u, "").trim();
      const description = htmlToText(tag("description"));
      // "Anywhere in the World" is often wrong; the posting's own "Headquarters:" line
      // (e.g. "Remote - United States", "Remote, APAC") says where they actually hire.
      const hq = description.match(/^Headquarters:\s*(.+)$/m)?.[1].trim();
      const listed = region === "Anywhere in the World" ? "Worldwide" : [region, country].filter(Boolean).join(", ");
      jobs.set(link, {
        id: `wwr-${link.split("/").pop()}`,
        source: "wwr",
        sourceName: "We Work Remotely",
        title: full.slice(i + 2),
        company: full.slice(0, i),
        location: hq || listed,
        remote: true,
        salary: null,
        tags: [tag("category"), tag("type")].filter(Boolean),
        postedAt: new Date(tag("pubDate")).toISOString(),
        url: link,
        applyUrl: link,
        description,
      });
    }
  }
  return [...jobs.values()];
}

async function workingNomads() {
  const d = await getJson("https://www.workingnomads.com/api/exposed_jobs/");
  return d
    .filter((j) => /development|administration|customer success/i.test(j.category_name ?? ""))
    .map((j) => ({
      id: `workingnomads-${j.url.match(/(\d+)\/?$/)?.[1] ?? j.url}`,
      source: "workingnomads",
      sourceName: "Working Nomads",
      title: decodeEntities(j.title),
      company: decodeEntities(j.company_name ?? ""),
      location: j.location ?? "",
      remote: true,
      salary: null,
      tags: (j.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean),
      postedAt: new Date(j.pub_date).toISOString(),
      url: j.url,
      applyUrl: j.url,
      description: htmlToText(j.description),
    }));
}

async function greenhouse(board) {
  const d = await getJson(`https://boards-api.greenhouse.io/v1/boards/${board}/jobs?content=true`);
  return d.jobs.map((j) => {
    const location = j.location?.name ?? "";
    return {
      id: `greenhouse-${board}-${j.id}`,
      source: "greenhouse",
      sourceName: `${j.company_name ?? board} careers`,
      title: j.title,
      company: j.company_name ?? board,
      location,
      remote: looksRemote(location),
      salary: null,
      tags: (j.departments ?? []).map((x) => x.name),
      postedAt: j.first_published ?? j.updated_at,
      url: j.absolute_url,
      applyUrl: j.absolute_url,
      description: htmlToText(j.content),
    };
  });
}

async function ashby(board) {
  const d = await getJson(`https://api.ashbyhq.com/posting-api/job-board/${board}?includeCompensation=true`);
  return d.jobs
    .filter((j) => j.isListed !== false)
    .map((j) => {
      const locs = [j.location, ...(j.secondaryLocations ?? []).map((l) => l.location)].filter(Boolean).join("; ");
      return {
        id: `ashby-${board}-${j.id}`,
        source: "ashby",
        sourceName: `${board} careers`,
        title: j.title,
        company: board.charAt(0).toUpperCase() + board.slice(1),
        location: locs,
        remote: j.isRemote || j.workplaceType === "Remote" || looksRemote(locs),
        salary: j.compensation?.compensationTierSummary ?? null,
        tags: [j.department, j.team].filter(Boolean),
        postedAt: j.publishedAt,
        url: j.jobUrl,
        applyUrl: j.applyUrl ?? j.jobUrl,
        description: htmlToText(j.descriptionHtml),
      };
    });
}

async function lever(board) {
  const d = await getJson(`https://api.lever.co/v0/postings/${board}?mode=json`);
  return d.map((j) => {
    const location = j.categories?.location ?? "";
    return {
      id: `lever-${board}-${j.id}`,
      source: "lever",
      sourceName: `${board} careers`,
      title: j.text,
      company: board.charAt(0).toUpperCase() + board.slice(1),
      location,
      remote: j.workplaceType === "remote" || looksRemote(location, j.categories?.commitment),
      salary: null,
      tags: [j.categories?.team, j.categories?.commitment].filter(Boolean),
      postedAt: new Date(j.createdAt).toISOString(),
      url: j.hostedUrl,
      applyUrl: j.applyUrl ?? j.hostedUrl,
      description: `${j.descriptionPlain ?? ""}\n\n${(j.lists ?? []).map((l) => `${l.text}\n${htmlToText(l.content)}`).join("\n\n")}`.trim(),
    };
  });
}

// ---------- main ----------

async function main() {
  const tasks = [
    ["Remotive", remotive],
    ["Remote OK", remoteOk],
    ["Jobicy", jobicy],
    ["Himalayas", himalayas],
    ["We Work Remotely", weWorkRemotely],
    ["Working Nomads", workingNomads],
    ...greenhouseBoards.map((b) => [`Greenhouse/${b}`, () => greenhouse(b)]),
    ...ashbyBoards.map((b) => [`Ashby/${b}`, () => ashby(b)]),
    ...leverBoards.map((b) => [`Lever/${b}`, () => lever(b)]),
  ];

  const results = await Promise.all(
    tasks.map(async ([name, fn]) => {
      try {
        const all = await fn();
        const kept = all.filter((j) => (j.location_ok ? keep({ ...j, location: "" }) : keep(j)));
        console.log(`  ${name.padEnd(24)} ${String(all.length).padStart(4)} listed, ${String(kept.length).padStart(3)} possible fits`);
        return kept;
      } catch (err) {
        console.warn(`  ${name.padEnd(24)} failed: ${err.message}`);
        return [];
      }
    }),
  );

  await mkdir(DATA_DIR, { recursive: true });
  let existing = [];
  try {
    existing = JSON.parse(await readFile(JOBS_FILE, "utf8"));
  } catch {}
  const byId = new Map(existing.map((j) => [j.id, j]));

  // The same job often appears on an aggregator and on the company's own board.
  // Keep one copy, preferring the company's board (it links straight to the application).
  const directFirst = (j) => (["greenhouse", "ashby", "lever"].includes(j.source) ? 0 : 1);
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const unique = new Map();
  for (const job of results.flat().sort((a, b) => directFirst(a) - directFirst(b))) {
    const key = `${norm(job.company)}|${norm(job.title)}`;
    if (!unique.has(key)) unique.set(key, job);
  }

  const now = new Date().toISOString();
  let added = 0;
  for (const job of unique.values()) {
    delete job.location_ok;
    job.description = job.description.slice(0, 8000);
    const prev = byId.get(job.id);
    if (!prev) added++;
    byId.set(job.id, { ...job, firstSeen: prev?.firstSeen ?? now, lastSeen: now });
  }

  const jobs = [...byId.values()]
    .filter((j) => daysAgo(j.lastSeen) <= DROP_AFTER_DAYS)
    .sort((a, b) => (b.postedAt ?? "").localeCompare(a.postedAt ?? ""));

  await writeFile(JOBS_FILE, JSON.stringify(jobs, null, 2));
  console.log(`\n${added} new, ${jobs.length} total → ${path.relative(process.cwd(), JOBS_FILE)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
