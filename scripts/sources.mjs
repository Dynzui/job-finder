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
  "turing", // global-remote engineering roles
  "invisible", // hires worldwide
  "hackerrank", // occasional global-remote and student roles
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
  "railway", // fully remote, hires globally
  "neon", // has Asia-remote roles
];

export const leverBoards = [
  "toptal", // remote, hires from anywhere
];

// We Work Remotely category feeds (RSS). Customer support is included because it
// carries technical-support roles; the title filter below drops the rest.
export const wwrCategories = [
  "remote-full-stack-programming-jobs",
  "remote-front-end-programming-jobs",
  "remote-back-end-programming-jobs",
  "remote-devops-sysadmin-jobs",
  "remote-customer-support-jobs",
];

// On-site or hybrid jobs are kept only if they are here.
export const onsiteAllow = /bacolod|negros|talisay|silay/i;

// A title must match this to be kept...
export const titleInclude =
  /\b(developer|engineer|engineering|programmer|front[- ]?end|back[- ]?end|full[- ]?stack|web|software|python|django|react|next\.?js|flutter|mobile|javascript|typescript|node|\.net|c#|qa|tester|automation|devops|intern|trainee|graduate|it|tech support|technical support|help ?desk|service desk|desktop support|application support|it specialist|it technician|it assistant|it associate|system(s)? admin(istrator)?|network (technician|support|admin(istrator)?))\b/i;

// ...and must NOT match this (too senior or not a dev role).
export const titleExclude =
  /\b(senior|sr\.?|staff|principal|lead|head|manager|director|architect|vp|vice president|chief|distinguished|expert|iii|iv|sales|account executive|recruiter|marketing manager|counsel|attorney)\b/i;

// Titles that name a place or language you can't work in ("Support Engineer, India",
// "Integration Engineer (Chicago)", "Spanish-Speaking"). Many "worldwide" listings
// are really region-locked, and the title is often the only clue.
export const titleRegionExclude =
  /\b(us|usa|u\.s\.|united states|americas?|north america|namer|canada|uk|united kingdom|emea|europe|eu|dach|latam|latin america|brazil|mexico|argentina|colombia|chile|india|singapore|australia|anz|new zealand|japan|korea|china|germany|france|spain|bulgaria|poland|romania|chicago|new york|nyc|san francisco|sf|seattle|austin|boston|denver|london|berlin|toronto|tokyo|bangalore|bengaluru|spanish|french|german|portuguese|japanese|mandarin|korean|italian|dutch)\b|,\s*(west|east|northeast|northwest|southwest|central|midwest)\s*$/i;

// Locations you can work from. A remote job whose location matches this is kept.
export const locationAllow =
  /(anywhere|worldwide|world-wide|global|globally|apac|asia|southeast asia|sea\b|philippines|manila|cebu|bacolod|negros|visayas|iloilo|any location|all locations|international|remote$|^remote$|utc\+[0-9])/i;

// Jobs older than this are skipped.
export const maxAgeDays = 30;
