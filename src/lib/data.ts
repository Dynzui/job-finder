import "server-only";
import fs from "node:fs";
import path from "node:path";
import { marked } from "marked";
import type { Application, Job, JobWithScore, Score } from "./types";

/**
 * Your real data lives in ./data (git-ignored). When it is missing — e.g. on the
 * public Vercel deployment — the app falls back to the fictional ./demo-data.
 */
const ROOT = process.cwd();
const PRIVATE_DIR = path.join(ROOT, "data");
export const IS_DEMO =
  process.env.JOB_FINDER_DEMO === "1" || !fs.existsSync(path.join(PRIVATE_DIR, "jobs.json"));
const DATA_DIR = IS_DEMO ? path.join(ROOT, "demo-data") : PRIVATE_DIR;

function readJson<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), "utf8")) as T;
  } catch {
    return fallback;
  }
}

function readText(file: string): string | null {
  try {
    return fs.readFileSync(path.join(DATA_DIR, file), "utf8");
  } catch {
    return null;
  }
}

const safeId = (id: string) => id.replace(/[^a-zA-Z0-9._-]/g, "_");

export function getJobs(): JobWithScore[] {
  const jobs = readJson<Job[]>("jobs.json", []);
  const scores = readJson<Record<string, Score>>("scores.json", {});
  return jobs
    .map((j) => ({
      ...j,
      fit: scores[j.id] ?? null,
      tailored: fs.existsSync(path.join(DATA_DIR, "applications", safeId(j.id))),
    }))
    .sort((a, b) => (b.fit?.score ?? -1) - (a.fit?.score ?? -1) || b.postedAt.localeCompare(a.postedAt));
}

export function getJob(id: string): JobWithScore | null {
  return getJobs().find((j) => j.id === id) ?? null;
}

/** Splits "---\nkey: value\n---\nbody" front matter used by email.md. */
function frontMatter(text: string): { meta: Record<string, string>; body: string } {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { meta: {}, body: text.trim() };
  const meta: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return { meta, body: m[2].trim() };
}

export function getApplication(id: string): Application {
  const dir = path.join("applications", safeId(id));
  const resume = readText(path.join(dir, "resume.md"));
  const email = readText(path.join(dir, "email.md"));
  const notes = readText(path.join(dir, "notes.md"));
  const parsed = email ? frontMatter(email) : null;
  return {
    resumeHtml: resume ? (marked.parse(resume, { async: false }) as string) : null,
    email: parsed
      ? { to: parsed.meta.to || null, subject: parsed.meta.subject ?? "", body: parsed.body }
      : null,
    notes: notes ? (marked.parse(notes, { async: false }) as string) : null,
  };
}
