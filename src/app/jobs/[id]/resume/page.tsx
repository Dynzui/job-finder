import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/ui";
import { getApplication, getJob, getJobs } from "@/lib/data";

export function generateStaticParams() {
  // Cache Components needs at least one entry; jobs without a resume 404.
  return getJobs().map((j) => ({ id: j.id }));
}

export default async function ResumePage({ params }: PageProps<"/jobs/[id]/resume">) {
  const { id } = await params;
  const job = getJob(decodeURIComponent(id));
  if (!job) notFound();
  const { resumeHtml } = getApplication(job.id);
  if (!resumeHtml) notFound();

  return (
    <main className="mx-auto w-full max-w-[52rem] px-5 py-8 print:p-0">
      <div className="mb-6 flex items-center justify-between print:hidden">
        <Link href={`/jobs/${encodeURIComponent(job.id)}`} className="text-sm text-zinc-500 hover:underline">
          ← {job.title} at {job.company}
        </Link>
        <PrintButton />
      </div>
      <article className="resume rounded-xl bg-white p-10 text-zinc-900 shadow-sm ring-1 ring-zinc-200 print:rounded-none print:p-0 print:shadow-none print:ring-0" dangerouslySetInnerHTML={{ __html: resumeHtml }} />
    </main>
  );
}
