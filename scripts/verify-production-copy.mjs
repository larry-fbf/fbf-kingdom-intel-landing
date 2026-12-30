import { readFileSync } from "node:fs";

const checks = [
  ...['app/page.tsx', 'app/dashboard/page.tsx', 'app/thank-you/page.tsx', 'app/dashboard/ShareMasterclassButton.tsx', 'app/layout.tsx'].map(file => ({
    file, mustInclude: ['Kingdom Intelligence Workshop'],
    mustNotMatch: [/JAN13_LOCAL_REVIEW|LocalReview|data-review|Ultimate Life|three-day|zoom\.us|\bVIP\b|January 5–7/i],
  })),
  {
    file: "app/page.tsx",
    mustInclude: [
      '<EventTime variant="dates" />',
      '<EventTime />',
      '<EventTime variant="range" />',
    ],
    mustNotMatch: [
      /June\s*9/i,
      /June\s*10/i,
      /June\s*11/i,
      /June\s*9\s*(?:-|&ndash;|\\u2013)\s*11/i,
      /July\s*28/i,
      /August\s*18/i,
    ],
  },
  {
    file: "app/vip/VIPUpsellPage.tsx",
    mustInclude: [
      '<EventTime event="vip" />',
      "Lifetime access to The Ultimate Life & Business Reset replays",
      "The S.W.E.E.T. Spot Audit",
      "VIP rooms",
    ],
    mustNotMatch: [/Top 10 CEO leadership hacks/i, /July\s*30/i],
  },
];

let failed = false;

for (const check of checks) {
  const source = readFileSync(check.file, "utf8");
  // Only the exact approved, public webinar registration URL may appear on the dashboard.
  const checkedSource = check.file === 'app/dashboard/page.tsx'
    ? source.replace('const ZOOM_URL = "https://us02web.zoom.us/webinar/register/WN_ZwyUtBhmTzeerZ1Wy9LLPw";', '')
    : source;

  for (const text of check.mustInclude) {
    if (!source.includes(text)) {
      failed = true;
      console.error(`[copy guard] ${check.file} is missing required copy: ${text}`);
    }
  }

  for (const pattern of check.mustNotMatch) {
    if (pattern.test(checkedSource)) {
      failed = true;
      console.error(`[copy guard] ${check.file} contains forbidden copy matching: ${pattern}`);
    }
  }
}

if (failed) {
  console.error("[copy guard] Refusing to build because production event copy looks wrong.");
  process.exit(1);
}

console.log("[copy guard] Production event copy verified.");
