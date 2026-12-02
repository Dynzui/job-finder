"use client";
import { IBM_Plex_Sans, Inter, Source_Serif_4 } from "next/font/google";
import { useSyncExternalStore } from "react";

// Fonts are self-hosted by next/font and embedded in the PDF when printing,
// so ATS software reads the text the same whichever one is picked.
const inter = Inter({ subsets: ["latin"], display: "swap" });
const plex = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap" });
const serif = Source_Serif_4({ subsets: ["latin"], display: "swap" });

const FONTS = {
  inter: { label: "Inter (clean, modern)", className: inter.className },
  plex: { label: "IBM Plex Sans (technical)", className: plex.className },
  serif: { label: "Source Serif (classic)", className: serif.className },
} as const;
type FontKey = keyof typeof FONTS;
const DEFAULT: FontKey = "inter";
const KEY = "job-finder:resume-font";

const listeners = new Set<() => void>();
function getFont(): FontKey {
  const v = localStorage.getItem(KEY);
  return v && v in FONTS ? (v as FontKey) : DEFAULT;
}
function setFont(v: FontKey) {
  localStorage.setItem(KEY, v);
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function ResumeFontPicker() {
  const font = useSyncExternalStore(subscribe, getFont, () => DEFAULT);
  return (
    <label className="flex items-center gap-2 text-sm text-zinc-500">
      Font
      <select
        value={font}
        onChange={(e) => setFont(e.target.value as FontKey)}
        className="rounded-lg border border-zinc-300 bg-transparent px-2 py-1.5 text-zinc-900 dark:border-zinc-700 dark:text-zinc-100"
      >
        {Object.entries(FONTS).map(([k, f]) => (
          <option key={k} value={k}>
            {f.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function ResumeArticle({ html }: { html: string }) {
  const font = useSyncExternalStore(subscribe, getFont, () => DEFAULT);
  return (
    <article
      className={`resume ${FONTS[font].className} rounded-xl bg-white p-10 text-zinc-900 shadow-sm ring-1 ring-zinc-200 print:rounded-none print:p-0 print:shadow-none print:ring-0`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
