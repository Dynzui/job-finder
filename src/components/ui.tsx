"use client";
import { useState, useSyncExternalStore } from "react";
import { setStatus, useStatus } from "@/lib/status";
import { STATUSES, type Score, type Status } from "@/lib/types";

const VERDICT_STYLE: Record<string, string> = {
  strong: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200",
  possible: "bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200",
  stretch: "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200",
  skip: "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400",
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
      className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900"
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
      className="rounded-lg bg-zinc-900 px-3 py-1.5 text-sm text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900"
    >
      Save as PDF
    </button>
  );
}
