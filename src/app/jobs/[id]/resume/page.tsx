import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ResumeArticle, ResumeFontPicker } from "@/components/ResumeView";
import { PrintButton } from "@/components/ui";
import { getApplication, getJob, getJobs } from "@/lib/data";

export function generateStaticParams() {
  // Cache Components needs at least one entry; jobs without a resume 404.
  return getJobs().map((j) => ({ id: j.id }));
}

// The page title becomes the PDF's file name and title, so name it after the candidate.
export async function generateMetadata({ params }: PageProps<"/jobs/[id]/resume">): Promise<Metadata> {
  const { id } = await params;
  const { resumeHtml } = getApplication(decodeURIComponent(id));
  const name = resumeHtml?.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]+>/g, "").trim();
  return { title: name ? `${name} Resume` : "Resume" };
}

export default async function ResumePage({ params }: PageProps<"/jobs/[id]/resume">) {
  const { id } = await params;
  const job = getJob(decodeURIComponent(id));
  if (!job) notFound();
  const { resumeHtml } = getApplication(job.id);
  if (!resumeHtml) notFound();

  return (
    <main className="mx-auto w-full max-w-[52rem] px-5 py-8 print:p-0">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/jobs/${encodeURIComponent(job.id)}`} className="text-sm text-zinc-500 hover:underline">
          ← {job.title} at {job.company}
        </Link>
        <div className="flex items-center gap-3">
          <ResumeFontPicker />
          <PrintButton />
        </div>
      </div>
      <ResumeArticle html={resumeHtml} />
    </main>
  );
}
