"use client";
import { useState, useSyncExternalStore } from "react";
import { setStatus, useStatus } from "@/lib/status";
import type { Schedule } from "@/lib/schedule";
import { STATUSES, type Score, type Status } from "@/lib/types";

const VERDICT_STYLE: Record<string, string> = {
  strong: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/20",
  possible: "bg-sky-50 text-sky-700 ring-1 ring-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-500/20",
  stretch: "bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20",
  skip: "bg-zinc-100 text-zinc-500 ring-1 ring-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:ring-zinc-700",
};

export function ScoreBadge({ fit, large = false }: { fit: Score | null; large?: boolean }) {
  const size = large ? "h-16 w-16 text-2xl" : "h-12 w-12 text-lg";
  if (!fit)
    return (
      <div
        title="Not scored yet — run /score-jobs in Claude Code"
        className={`${size} grid shrink-0 place-items-center rounded-xl border border-dashed border-zinc-300 text-xs text-zinc-400 dark:border-zinc-700`}
      >
        —
      </div>
    );
  return (
    <div
      title={`${fit.verdict} fit`}
      className={`${size} ${VERDICT_STYLE[fit.verdict]} grid shrink-0 place-items-center rounded-xl font-semibold tabular-nums`}
    >
      {fit.score}
    </div>
  );
}

export function VerdictPill({ verdict }: { verdict: string }) {
  return (
    <span className={`${VERDICT_STYLE[verdict]} rounded-full px-2 py-0.5 text-xs font-medium capitalize`}>
      {verdict} fit
    </span>
  );
}

const STATUS_LABEL: Record<Status, string> = {
  new: "New",
  saved: "Saved",
  applied: "Applied",
  interviewing: "Interviewing",
  offer: "Offer",
  rejected: "Rejected",
  hidden: "Hidden",
};

export function StatusSelect({ id }: { id: string }) {
  const status = useStatus(id);
  return (
    <select
      aria-label="Application status"
      value={status}
      onChange={(e) => setStatus(id, e.target.value as Status)}
      onClick={(e) => e.stopPropagation()}
      className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-sm text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
    >
      {STATUSES.map((s) => (
        <option key={s} value={s}>
          {STATUS_LABEL[s]}
        </option>
      ))}
    </select>
  );
}

// Today's day number; null while rendering on the server so the HTML stays static.
const today = () => Math.floor(Date.now() / 86_400_000);
const noSubscribe = () => () => {};

export function TimeAgo({ iso }: { iso: string }) {
  const now = useSyncExternalStore(noSubscribe, today, () => null);
  if (now === null) return <time dateTime={iso}>{iso.slice(0, 10)}</time>;
  const days = now - Math.floor(new Date(iso).getTime() / 86_400_000);
  return <time dateTime={iso}>{days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`}</time>;
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
      className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
    >
      {done ? "Copied" : label}
    </button>
  );
}

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-lg bg-zinc-800 px-3 py-1.5 text-sm text-white hover:bg-zinc-700 dark:bg-zinc-200 dark:text-zinc-900 dark:hover:bg-zinc-300"
    >
      Save as PDF
    </button>
  );
}

const SHIFT_STYLE: Record<string, { icon: string; cls: string }> = {
  day: { icon: "☀", cls: "bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300" },
  evening: { icon: "◐", cls: "bg-orange-50 text-orange-800 dark:bg-orange-500/10 dark:text-orange-300" },
  night: { icon: "☾", cls: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300" },
  flexible: { icon: "↔", cls: "bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-300" },
  rotating: { icon: "↻", cls: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" },
  varies: { icon: "?", cls: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300" },
};

/** Working hours in Philippine time, detected from the posting. */
export function ShiftBadge({ schedule }: { schedule: Schedule | null }) {
  if (!schedule)
    return <span className="rounded-md px-2 py-0.5 text-xs text-zinc-400 ring-1 ring-zinc-200 dark:ring-zinc-700">Hours not stated</span>;
  const s = SHIFT_STYLE[schedule.kind];
  return (
    <span title={schedule.detail} className={`rounded-md px-2 py-0.5 text-xs font-medium ${s.cls}`}>
      {s.icon} {schedule.label}
    </span>
  );
}
