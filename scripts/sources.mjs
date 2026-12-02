// Where the collector looks for jobs, and what counts as a possible fit.
// Edit these lists freely: they are the only "settings" the collector has.

// Company job boards with free public JSON feeds.
// Find a company's slug in its careers URL, e.g. job-boards.greenhouse.io/<slug>.
export const greenhouseBoards = [
  "gitlab",
  "canonical",
  "vercel",
  "mozilla",
  "wikimedia",
  "grafanalabs",
  "cloudflare",
];

export const ashbyBoards = [
  "supabase",
  "posthog",
  "zapier",
  "linear",
  "n8n",
  "livekit",
  "sentry",
  "replit",
];

export const leverBoards = [
  // e.g. "spotify" — most Lever boards are office-based, so none by default.
];

// A title must match this to be kept...
export const titleInclude =
  /\b(developer|engineer|engineering|programmer|front[- ]?end|back[- ]?end|full[- ]?stack|web|software|python|django|react|next\.?js|flutter|mobile|javascript|typescript|node|\.net|c#|qa|tester|automation|devops|intern|trainee|graduate|it|tech support|technical support|help ?desk|service desk|desktop support|application support|it specialist|it technician|it assistant|it associate|system(s)? admin(istrator)?|network (technician|support|admin(istrator)?))\b/i;

// ...and must NOT match this (too senior or not a dev role).
export const titleExclude =
  /\b(senior|sr\.?|staff|principal|lead|head|manager|director|architect|vp|vice president|chief|distinguished|expert|iii|iv|sales|account executive|recruiter|marketing manager|counsel|attorney)\b/i;

// Locations you can work from. A remote job whose location matches this is kept.
export const locationAllow =
  /(anywhere|worldwide|world-wide|global|globally|apac|asia|southeast asia|sea\b|philippines|manila|cebu|bacolod|negros|visayas|iloilo|any location|all locations|international|remote$|^remote$|utc\+[0-9])/i;

// Jobs older than this are skipped.
export const maxAgeDays = 30;
