/**
 * Works out what hours a job expects, in Philippine time (UTC+8), from the
 * posting text. Plain pattern matching: no AI, so it runs on every page load
 * and on jobs that were scored before this existed. The sentence it matched is
 * returned so you can check it.
 *
 * 1. An explicit time range with a timezone ("9 AM – 6 PM EST") is converted to
 *    PH time. Daylight saving is ignored, so times can be an hour off.
 * 2. Otherwise, timezone or shift wording ("US business hours", "graveyard",
 *    "AU business hours", "async") gives a general answer.
 */

export type ShiftKind = "day" | "evening" | "night" | "flexible" | "rotating" | "varies";

export type Schedule = {
  kind: ShiftKind;
  label: string; // short, for badges and filters
  detail: string; // what it means in PH time
  quote: string; // the sentence it came from
};

const LABEL: Record<ShiftKind, string> = {
  day: "Day shift",
  evening: "Afternoon–evening",
  night: "Night shift",
  flexible: "Flexible hours",
  rotating: "Rotating shifts",
  varies: "Mixed hours",
};

// ---------- 1. explicit time ranges ----------

// UTC offsets (standard time).
const ZONES: [RegExp, number, string][] = [
  [/\b(PHT|PHST)\b|philippine (standard )?time|manila time|PH time/i, 8, "PH"],
  [/\b(EST|EDT|ET)\b|eastern (standard )?time|new york/i, -5, "US Eastern"],
  [/\b(CST|CDT|CT)\b|central (standard )?time/i, -6, "US Central"],
  [/\b(MST|MDT)\b|mountain (standard )?time/i, -7, "US Mountain"],
  [/\b(PST|PDT|PT)\b(?! partners)|pacific (standard )?time|california/i, -8, "US Pacific"],
  [/\b(GMT|UTC)\b(?!\s?[+-]\s?\d)|\bUK time\b|london/i, 0, "UK/UTC"],
  [/\b(CET|CEST)\b|central european/i, 1, "Central Europe"],
  [/\b(AEST|AEDT)\b|\bNSW\b|sydney|melbourne/i, 10, "Australian Eastern"],
  [/\b(SGT|HKT)\b|singapore time/i, 8, "Singapore"],
];

const RANGE =
  /(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?\s*(?:-|–|—|to)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?/i;

function to24(h: number, ap?: string): number {
  if (!ap) return h % 24;
  const pm = /^p/i.test(ap);
  if (h === 12) return pm ? 12 : 0;
  return pm ? h + 12 : h;
}

function fmt(h: number): string {
  h = ((h % 24) + 24) % 24;
  if (h === 0) return "12 AM";
  if (h === 12) return "12 PM";
  return h < 12 ? `${h} AM` : `${h - 12} PM`;
}

function kindForPhStart(h: number): ShiftKind {
  if (h >= 5 && h < 12) return "day";
  if (h >= 12 && h < 18) return "evening";
  return "night";
}

function fromRange(sentence: string): Schedule | null {
  const m = RANGE.exec(sentence);
  if (!m) return null;
  const startH = Number(m[1]);
  const endH = Number(m[4]);
  if (startH > 24 || endH > 24) return null;
  // Need an am/pm or 24h clock time with minutes to trust it's a time, not "2-4 years".
  if (!m[3] && !m[6] && !m[2] && !m[5]) return null;
  const endAp = m[6] ?? m[3];
  const startAp = m[3] ?? (m[6] && startH <= endH ? m[6] : m[6] ? (/^p/i.test(m[6]) ? "am" : "pm") : undefined);
  const start = to24(startH, startAp);
  const end = to24(endH, endAp);

  // Is the range itself stated in PH time? ("10:00 PM - 7:00 AM Philippine Time")
  const after = sentence.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 25);
  if (ZONES[0][0].test(after) || (ZONES[0][0].test(sentence) && !ZONES.slice(1).some(([re]) => re.test(sentence)))) {
    const kind = kindForPhStart(start);
    return { kind, label: LABEL[kind], detail: `${fmt(start)}–${fmt(end)} Philippine time.`, quote: sentence };
  }

  const zone = ZONES.slice(1).find(([re]) => re.test(sentence));
  if (!zone) return null;
  const shift = 8 - zone[1];
  const phStart = start + shift;
  const converted = `${fmt(start)}–${fmt(end)} ${zone[2]} is about ${fmt(phStart)}–${fmt(end + shift)} Philippine time`;
  // "Flexible, with some overlap with 8 AM–5 PM ET" only needs part of that window.
  if (/overlap|flexib/i.test(sentence)) {
    return { kind: "flexible", label: "Flexible + overlap", detail: `Mostly flexible, with some overlap with ${converted}.`, quote: sentence };
  }
  const kind = kindForPhStart(((phStart % 24) + 24) % 24);
  return { kind, label: LABEL[kind], detail: `${converted}.`, quote: sentence };
}

// ---------- 2. wording ----------

type Rule = { kind: Exclude<ShiftKind, "varies">; region: string; detail: string; re: RegExp; skip?: RegExp };

// Order matters: explicit statements beat timezone hints.
const RULES: Rule[] = [
  {
    kind: "day",
    region: "PH",
    detail: "Philippine business hours.",
    re: /\b(PHT|Manila time|Philippine (business )?hours|PH (business )?(time|hours)|UTC\s?\+\s?8|GMT\s?\+\s?8|day ?shift|morning shift)\b/i,
  },
  {
    kind: "night",
    region: "night",
    detail: "Night shift in the Philippines.",
    re: /\b(graveyard|night ?shift|overnight|nightshift)\b/i,
    skip: /\b(not|no|don'?t|never|avoid)\b/i,
  },
  {
    kind: "night",
    region: "US",
    detail: "US hours: about 9 PM–6 AM PH time for US Eastern, 12 AM–9 AM for US Pacific.",
    re: /\b(EST|EDT|PST|CST|CDT|MST)\b|\b(eastern|pacific|central|mountain) (standard )?time\b|\bu\.?s\.? (business |working |work )?hours\b|\b(us|u\.s\.) time ?zones?\b|\b(california|new york( city)?) (hours|time)\b|north american (business )?hours|\b(us|u\.s\.) (and|or|&) (european|eu|emea)\b/i,
  },
  {
    kind: "day",
    region: "AU",
    detail: "Australian hours: about 6 AM–3 PM PH time.",
    re: /\b(AEST|AEDT|ACST|AWST|NSW)\b|\b(australian|au|aus) (business |working )?hours\b|\b(sydney|melbourne|brisbane|adelaide|perth) (business )?(hours|time)\b/i,
  },
  {
    kind: "evening",
    region: "UK/EU",
    detail: "UK/Europe hours: about 3 PM–12 AM PH time for the UK, 2 PM–11 PM for central Europe.",
    re: /\b(GMT|BST|CET|CEST)\b(?!\s?\+\s?8)|\b(uk|european|emea|europe|eu) (business |working )?(hours|time ?zones?)\b|\b(eu|emea) (and|or|&) (us|u\.s\.)|\b(us|u\.s\.) (and|or|&) (european|eu|emea)\b|emea time ?zone/i,
  },
  {
    kind: "day",
    region: "APAC",
    detail: "Asia-Pacific business hours, roughly Philippine daytime.",
    re: /\b(SGT|HKT|JST)\b|\bapac (business )?(hours|time ?zones?)\b|during apac hours|asia(n)? (business )?hours/i,
  },
  {
    kind: "rotating",
    region: "rotating",
    detail: "Shifts rotate, which can include nights and weekends.",
    re: /\b(rotating shifts?|shifts? on a rota|on-call|shift work|24\/7 (coverage|support))\b/i,
  },
  {
    kind: "flexible",
    region: "flexible",
    detail: "Flexible or async: you mostly set your own hours.",
    re: /\b((operate|work|working|remote and) asynchronous(ly)?|async-first|flexible (working )?hours|flexible schedul\w*|manage your own (time|schedule)|own hours|choose when|every time ?zone)\b/i,
  },
];

export function detectSchedule(description: string, location = ""): Schedule | null {
  const sentences = `${location}\n${description}`
    .split(/\n|(?<=[.!?])\s+(?=[A-Z])/)
    .map((s) => s.trim().replace(/^([-*•·]|â¢)\s*/, ""))
    .filter((s) => s && s.length < 400);

  // 1. A real time range wins.
  for (const s of sentences) {
    if (!/(am|pm|a\.m\.|p\.m\.|\d:\d\d)/i.test(s)) continue;
    const r = fromRange(s);
    if (r) return r;
  }

  // 2. Wording.
  const hits: { rule: Rule; quote: string }[] = [];
  for (const rule of RULES) {
    const quote = sentences.find((s) => rule.re.test(s) && !(rule.skip && rule.skip.test(s)));
    if (quote) hits.push({ rule, quote });
  }
  if (!hits.length) return null;
  const first = hits[0];

  // "Flexible, with a few hours of overlap with US Eastern" is flexible, not a night shift.
  if (first.rule.region === "US" && /overlap/i.test(first.quote)) {
    return {
      kind: "flexible",
      label: "Flexible + US overlap",
      detail: "Mostly flexible, with a few hours of overlap with the US (late night or early morning PH time).",
      quote: first.quote,
    };
  }

  // Several regions' hours named ("EU and US time zones") means the hours change.
  const timed = hits.filter((h) => ["day", "evening", "night"].includes(h.rule.kind) && h.rule.region !== "night");
  if (first.rule.region !== "PH" && first.rule.region !== "night" && new Set(timed.map((h) => h.rule.kind)).size > 1) {
    return {
      kind: "varies",
      label: LABEL.varies,
      detail: `Mentions more than one region's hours (${timed.map((h) => h.rule.region).join(", ")}). Check the posting.`,
      quote: first.quote,
    };
  }

  return { kind: first.rule.kind, label: LABEL[first.rule.kind], detail: first.rule.detail, quote: first.quote };
}
