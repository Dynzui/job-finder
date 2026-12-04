"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useStatuses } from "@/lib/status";
import type { JobWithScore, Status } from "@/lib/types";
import { ScoreBadge, ShiftBadge, StatusSelect, TimeAgo } from "./ui";

export type JobCard = Omit<JobWithScore, "description">;

const TABS = [
  { key: "matches", label: "Best matches" },
  { key: "all", label: "All jobs" },
  { key: "saved", label: "Saved" },
  { key: "pipeline", label: "Applied" },
  { key: "hidden", label: "Hidden" },
] as const;
type Tab = (typeof TABS)[number]["key"];

const PIPELINE: Status[] = ["applied", "interviewing", "offer", "rejected"];

const HOURS = [
  { key: "any", label: "Any hours" },
  { key: "day", label: "☀ Day shift" },
  { key: "evening", label: "◐ Afternoon–evening" },
  { key: "night", label: "☾ Night shift" },
  { key: "flexible", label: "↔ Flexible" },
  { key: "not-night", label: "Anything but night" },
  { key: "unknown", label: "Not stated" },
] as const;
type Hours = (typeof HOURS)[number]["key"];

function matchesHours(h: Hours, job: JobCard) {
  const k = job.schedule?.kind;
  if (h === "any") return true;
  if (h === "unknown") return !k;
  if (h === "not-night") return k !== "night" && k !== "rotating";
  return k === h;
}

function inTab(tab: Tab, job: JobCard, status: Status) {
  if (tab === "hidden") return status === "hidden";
  if (status === "hidden") return false;
  if (tab === "saved") return status === "saved";
  if (tab === "pipeline") return PIPELINE.includes(status);
  if (tab === "matches") return !!job.fit && job.fit.eligible && job.fit.score >= 60 && !PIPELINE.includes(status);
  return true;
}

export function JobBoard({ jobs }: { jobs: JobCard[] }) {
  const statuses = useStatuses();
  const [tab, setTab] = useState<Tab>(() => (jobs.some((j) => j.fit) ? "matches" : "all"));
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"score" | "newest">("score");
  const [hours, setHours] = useState<Hours>("any");

  const counts = useMemo(() => {
    const c = {} as Record<Tab, number>;
    for (const t of TABS) c[t.key] = jobs.filter((j) => inTab(t.key, j, statuses[j.id]?.status ?? "new")).length;
    return c;
  }, [jobs, statuses]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = jobs.filter(
      (j) =>
        inTab(tab, j, statuses[j.id]?.status ?? "new") &&
        matchesHours(hours, j) &&
        (!q || `${j.title} ${j.company} ${j.location} ${j.tags.join(" ")} ${j.fit?.matched.join(" ") ?? ""}`.toLowerCase().includes(q)),
    );
    return sort === "newest" ? [...list].sort((a, b) => b.postedAt.localeCompare(a.postedAt)) : list;
  }, [jobs, statuses, tab, query, sort, hours]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              tab === t.key
                ? "bg-zinc-800 text-white dark:bg-zinc-700 dark:text-zinc-50"
                : "text-zinc-600 hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:bg-zinc-800"
            }`}
          >
            {t.label} <span className="ml-1 tabular-nums opacity-60">{counts[t.key]}</span>
          </button>
        ))}
        <div className="ml-auto flex gap-2">
          <input
            type="search"
            placeholder="Search title, company, skill…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-56 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900"
          />
          <select
            aria-label="Working hours"
            value={hours}
            onChange={(e) => setHours(e.target.value as Hours)}
            className="rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-sm dark:border-zinc-800 dark:bg-zinc-900"
          >
            {HOURS.map((h) => (
              <option key={h.key} value={h.key}>
                {h.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as "score" | "newest")}
            className="rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-sm dark:border-zinc-800 dark:bg-zinc-900"
          >
            <option value="score">Best fit first</option>
            <option value="newest">Newest first</option>
          </select>
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="py-16 text-center text-sm text-zinc-500">
          {tab === "matches" && !jobs.some((j) => j.fit)
            ? "No jobs are scored yet. Run /score-jobs in Claude Code."
            : "Nothing here yet."}
        </p>
      ) : (
        <ul className="space-y-3">
          {shown.map((job) => (
            <li key={job.id} className="flex gap-4 rounded-xl border border-zinc-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <ScoreBadge fit={job.fit} />
              <div className="min-w-0 flex-1">
                <Link href={`/jobs/${encodeURIComponent(job.id)}`} className="group">
                  <h2 className="font-semibold leading-snug group-hover:underline group-hover:decoration-zinc-400 group-hover:underline-offset-4">{job.title}</h2>
                  <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
                    {job.company} · {job.location || "Remote"}
                    {job.salary && <> · {job.salary}</>} · <TimeAgo iso={job.postedAt} />
                  </p>
                </Link>
                {job.fit && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">{job.fit.summary}</p>}
                {job.fit && !job.fit.eligible && (
                  <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">Probably not open to applicants in the Philippines</p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <ShiftBadge schedule={job.schedule} />
                  {job.fit?.matched.slice(0, 6).map((s) => (
                    <span key={s} className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                      {s}
                    </span>
                  ))}
                  {!!job.fit?.missing.length && (
                    <span className="px-1 text-xs text-zinc-400 dark:text-zinc-500">
                      Gaps: {job.fit.missing.slice(0, 2).join(", ")}
                    </span>
                  )}
                  {job.tailored && (
                    <span className="rounded-md bg-violet-50 px-2 py-0.5 text-xs text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                      ✓ Tailored resume ready
                    </span>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                <StatusSelect id={job.id} />
                <span className="text-xs text-zinc-400 dark:text-zinc-500">via {job.sourceName}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
