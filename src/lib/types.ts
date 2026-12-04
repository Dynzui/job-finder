import type { Schedule } from "./schedule";

export type Job = {
  id: string;
  source: string;
  sourceName: string;
  title: string;
  company: string;
  location: string;
  remote: boolean;
  salary: string | null;
  tags: string[];
  postedAt: string;
  url: string;
  applyUrl: string;
  description: string;
  firstSeen: string;
  lastSeen: string;
};

export type Verdict = "strong" | "possible" | "stretch" | "skip";

/** Written by the /score-jobs Claude Code command into data/scores.json */
export type Score = {
  score: number; // 0–100
  verdict: Verdict;
  summary: string;
  matched: string[];
  missing: string[];
  eligible: boolean; // can the candidate legally/locationally take this job?
  scoredAt: string;
};

/** Written by the /tailor Claude Code command into data/applications/<id>/ */
export type Application = {
  resumeHtml: string | null;
  email: { to: string | null; subject: string; body: string } | null;
  notes: string | null;
};

export type JobWithScore = Job & { fit: Score | null; tailored: boolean; schedule: Schedule | null };

export const STATUSES = ["new", "saved", "applied", "interviewing", "offer", "rejected", "hidden"] as const;
export type Status = (typeof STATUSES)[number];
