import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyButton, ScoreBadge, ShiftBadge, StatusSelect, TimeAgo, VerdictPill } from "@/components/ui";
import { getApplication, getJob, getJobs } from "@/lib/data";

export function generateStaticParams() {
  return getJobs().map((j) => ({ id: j.id }));
}

export default async function JobPage({ params }: PageProps<"/jobs/[id]">) {
  const { id } = await params;
  const job = getJob(decodeURIComponent(id));
  if (!job) notFound();
  const app = getApplication(job.id);
  const fit = job.fit;

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-10">
      <Link href="/" className="text-sm text-zinc-500 hover:underline">
        ← All jobs
      </Link>

      <header className="mt-4 flex flex-wrap items-start gap-4">
        <ScoreBadge fit={fit} large />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold leading-tight tracking-tight">{job.title}</h1>
          <p className="mt-1 text-zinc-500 dark:text-zinc-400">
            {job.company} · {job.location || "Remote"}
            {job.salary && <> · {job.salary}</>} · posted <TimeAgo iso={job.postedAt} />
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusSelect id={job.id} />
          <a
            href={job.applyUrl}
            target="_blank"
            rel="noopener"
            className="rounded-lg bg-zinc-800 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-200 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            Apply on {job.sourceName} ↗
          </a>
        </div>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <section className="rounded-xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center gap-2">
              <h2 className="font-semibold">Working hours</h2>
              <ShiftBadge schedule={job.schedule} />
            </div>
            {job.schedule ? (
              <>
                <p className="mt-2 leading-relaxed text-zinc-700 dark:text-zinc-300">{job.schedule.detail}</p>
                <p className="mt-2 border-l-2 border-zinc-200 pl-3 text-sm italic text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
                  &ldquo;{job.schedule.quote}&rdquo;
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
                The posting doesn&apos;t say. Ask about the schedule before you apply, or check the full posting.
              </p>
            )}
          </section>

          {fit ? (
            <section className="rounded-xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-2">
                <h2 className="font-semibold">Why this score</h2>
                <VerdictPill verdict={fit.verdict} />
                {!fit.eligible && (
                  <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700 dark:bg-red-950 dark:text-red-300">
                    Location may not allow you
                  </span>
                )}
              </div>
              <p className="mt-2 leading-relaxed text-zinc-700 dark:text-zinc-300">{fit.summary}</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-400">You have</h3>
                  <ul className="mt-1 list-disc pl-5 text-sm">{fit.matched.map((m) => <li key={m}>{m}</li>)}</ul>
                </div>
                <div>
                  <h3 className="text-xs font-medium uppercase tracking-wide text-zinc-500">Gaps</h3>
                  <ul className="mt-1 list-disc pl-5 text-sm">{fit.missing.length ? fit.missing.map((m) => <li key={m}>{m}</li>) : <li>None noted</li>}</ul>
                </div>
              </div>
            </section>
          ) : (
            <Hint>
              Not scored yet. In Claude Code, run <code>/score-jobs</code>.
            </Hint>
          )}

          <section className="rounded-xl border border-zinc-200/80 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-3 font-semibold">Job description</h2>
            <Description text={job.description} />
            <p className="mt-4 text-xs text-zinc-500">
              Source: <a className="underline" href={job.url} target="_blank" rel="noopener">{job.sourceName}</a>
            </p>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="font-semibold">Tailored resume</h2>
            {app.resumeHtml ? (
              <>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Rewritten for this role from your profile.</p>
                <Link
                  href={`/jobs/${encodeURIComponent(job.id)}/resume`}
                  className="mt-3 inline-block rounded-lg bg-violet-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-violet-500"
                >
                  Open resume →
                </Link>
              </>
            ) : (
              <Hint>
                Run <code>/tailor {job.id}</code> in Claude Code to write a resume and email for this job.
              </Hint>
            )}
          </section>

          {app.email && (
            <section className="rounded-xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="font-semibold">Email / cover letter</h2>
              <p className="mt-2 text-sm">
                <span className="text-zinc-500">Subject:</span> {app.email.subject}
              </p>
              {app.email.to && (
                <p className="text-sm">
                  <span className="text-zinc-500">To:</span> {app.email.to}
                </p>
              )}
              <div className="mt-3 max-h-96 overflow-auto whitespace-pre-line rounded-lg bg-zinc-50 p-3 text-sm leading-relaxed text-zinc-700 dark:bg-zinc-950 dark:text-zinc-300">
                {app.email.body}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <CopyButton text={app.email.body} label="Copy text" />
                <CopyButton text={app.email.subject} label="Copy subject" />
                {app.email.to && (
                  <a
                    href={`mailto:${app.email.to}?subject=${encodeURIComponent(app.email.subject)}&body=${encodeURIComponent(app.email.body)}`}
                    className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                  >
                    Open in mail app
                  </a>
                )}
              </div>
              <p className="mt-3 text-xs text-zinc-500">Review it before sending. Nothing is sent automatically.</p>
            </section>
          )}

          {app.notes && (
            <section className="rounded-xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="font-semibold">Prep notes</h2>
              <div className="mt-2 space-y-2 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 [&_h2]:mt-4 [&_h2]:font-semibold [&_h3]:mt-3 [&_h3]:font-medium [&_li]:ml-4 [&_li]:list-disc" dangerouslySetInnerHTML={{ __html: app.notes }} />
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}

function Hint({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-2 rounded-lg bg-zinc-50 p-3 text-sm text-zinc-600 dark:bg-zinc-950 dark:text-zinc-400 [&_code]:rounded [&_code]:bg-zinc-200 [&_code]:px-1 [&_code]:font-mono [&_code]:text-xs dark:[&_code]:bg-zinc-800">
      {children}
    </p>
  );
}

/** Plain-text posting -> paragraphs and bullet lists, at a comfortable reading width. */
function Description({ text }: { text: string }) {
  const blocks: { list: boolean; lines: string[] }[] = [];
  for (const raw of text.split(/\n+/)) {
    const line = raw.trim();
    if (!line) continue;
    const bullet = /^([-*•·●▪–]|\d+[.)])\s+/.exec(line);
    const content = bullet ? line.slice(bullet[0].length) : line;
    const last = blocks.at(-1);
    if (bullet && last?.list) last.lines.push(content);
    else blocks.push({ list: !!bullet, lines: [content] });
  }
  return (
    <div className="max-w-[70ch] space-y-3 leading-relaxed text-zinc-700 dark:text-zinc-300">
      {blocks.map((b, i) =>
        b.list ? (
          <ul key={i} className="list-disc space-y-1 pl-5 marker:text-zinc-400">
            {b.lines.map((l, j) => (
              <li key={j}>{l}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{b.lines[0]}</p>
        ),
      )}
    </div>
  );
}
