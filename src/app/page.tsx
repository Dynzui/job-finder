import { JobBoard, type JobCard } from "@/components/JobBoard";
import { getJobs, IS_DEMO } from "@/lib/data";

export default function Home() {
  const jobs = getJobs();
  // The list doesn't need full descriptions; keep the page payload small.
  const cards: JobCard[] = jobs.map((j) => ({ ...j, description: undefined }));
  const scored = jobs.filter((j) => j.fit);
  const strong = scored.filter((j) => j.fit!.eligible && j.fit!.score >= 75).length;
  const tailored = jobs.filter((j) => j.tailored).length;
  const sources = [...new Set(jobs.map((j) => j.sourceName.replace(/ careers$/, "")))];

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-10">
      {IS_DEMO && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          <strong>Demo mode.</strong> You are viewing a fictional candidate and sample jobs. The real app runs
          locally on private data.{" "}
          <a className="font-medium underline" href="https://github.com/Dynzui/job-finder">
            See how it works on GitHub →
          </a>
        </div>
      )}
      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight">Job Finder</h1>
        <p className="mt-1 text-zinc-500 dark:text-zinc-400">
          Junior web developer and IT support roles, remote or in Bacolod, collected daily and scored against my
          profile by Claude.
        </p>
        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Jobs collected", jobs.length],
            ["Scored", scored.length],
            ["Strong fits", strong],
            ["Tailored applications", tailored],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-zinc-200/80 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
              <dt className="text-xs text-zinc-500">{label}</dt>
              <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </header>
      <JobBoard jobs={cards} />
      <footer className="mt-12 border-t border-zinc-200 pt-4 text-xs text-zinc-500 dark:border-zinc-800">
        Jobs from {sources.join(", ")}. Every listing links back to its original posting; apply on the source site.
      </footer>
    </main>
  );
}
