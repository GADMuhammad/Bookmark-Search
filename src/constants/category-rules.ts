// Deterministic, local Weighted Scoring Engine used by "Auto-Organize
// Bookmarks" to classify a bookmark into a category from its title and
// domain — no network calls, no ML model, just rules + weights so results
// are reproducible and instant even across thousands of bookmarks.

export type CategoryType =
  | "Social Media"
  | "Courses & Learning"
  | "Developer Tools"
  | "Productivity & Tools"
  | "Shopping & E-Commerce"
  | "Media & Entertainment"
  | "Reading & Knowledge"
  | "Finance & Business"
  | "Uncategorized"

// Display order for the dry-run preview modal (Uncategorized always last,
// see autoOrganize.ts).
export const CATEGORY_ORDER: Exclude<CategoryType, "Uncategorized">[] = [
  "Developer Tools",
  "Courses & Learning",
  "Productivity & Tools",
  "Social Media",
  "Media & Entertainment",
  "Reading & Knowledge",
  "Shopping & E-Commerce",
  "Finance & Business"
]

export const SCORE_WEIGHTS = {
  domain: 10, // exact domain match, e.g. github.com
  keyword: 5, // compound tech/topical keyword, e.g. "react", "typescript"
  contextual: 2 // weaker contextual modifier, e.g. "tutorial", "invoice"
} as const

// Bookmarks scoring below this against every category fall back to
// "Uncategorized" rather than being force-fit into the closest match.
export const MIN_SCORE = 3

interface CategoryRule {
  category: Exclude<CategoryType, "Uncategorized">
  domains: string[]
  keywords: string[]
  contextual: string[]
}

// Character-class-based Arabic normalization. Arabic has no letter casing,
// so `/i` is meaningless for it — spelling variants (e.g. أ/إ/آ/ا, ة/ه,
// ي/ى) are what actually cause missed matches, so they're folded to one
// canonical form here instead.
const ARABIC_ALEF = /[أإآا]/g
const ARABIC_TEH_HEH = /[ةه]/g
const ARABIC_YEH = /[ييى]/g

export function normalizeArabic(text: string): string {
  return text
    .replace(ARABIC_ALEF, "ا")
    .replace(ARABIC_TEH_HEH, "ه")
    .replace(ARABIC_YEH, "ي")
}

function normalizeMatchText(text: string): string {
  return normalizeArabic(text.toLowerCase())
}

const CATEGORY_RULES: CategoryRule[] = [
  {
    category: "Developer Tools",
    domains: [
      "github.com",
      "gitlab.com",
      "bitbucket.org",
      "stackoverflow.com",
      "stackexchange.com",
      "npmjs.com",
      "developer.mozilla.org",
      "w3schools.com",
      "vercel.com",
      "netlify.com",
      "dev.to",
      "codesandbox.io",
      "codepen.io",
      "jsfiddle.net",
      "replit.com",
      "leetcode.com",
      "hackerrank.com",
      "docker.com",
      "postman.com",
      "figma.com",
      "chatgpt.com",
      "openai.com",
      "claude.ai",
      "anthropic.com",
      "python.org",
      "nodejs.org",
      "php.net",
      "mongodb.com",
      "firebase.google.com",
      "supabase.com",
      "cloudflare.com",
      "digitalocean.com",
      "heroku.com",
      "render.com",
      "aws.amazon.com",
      "cloud.google.com",
      "azure.microsoft.com",
      "atlassian.com",
      "jira.com"
    ],
    keywords: [
      "react",
      "typescript",
      "javascript",
      "tailwind",
      "python",
      "docker",
      "kubernetes",
      "github",
      "git",
      "api",
      "npm",
      "backend",
      "frontend",
      "database",
      "sql",
      "ai",
      "chatbot",
      "machine learning",
      "برمجة",
      "مبرمج"
    ],
    contextual: [
      "code",
      "repo",
      "sdk",
      "framework",
      "library",
      "terminal",
      "server",
      "hosting",
      "cloud",
      "دالة",
      "كود"
    ]
  },
  {
    category: "Courses & Learning",
    domains: [
      "udemy.com",
      "coursera.org",
      "edx.org",
      "khanacademy.org",
      "pluralsight.com",
      "skillshare.com",
      "udacity.com",
      "freecodecamp.org",
      "codecademy.com",
      "brilliant.org",
      "duolingo.com",
      "masterclass.com",
      "scholar.google.com"
    ],
    keywords: [
      "course",
      "tutorial",
      "bootcamp",
      "lesson",
      "دورة",
      "تعلم",
      "كورس"
    ],
    contextual: ["lecture", "quiz", "certificate", "module", "شرح"]
  },
  {
    category: "Productivity & Tools",
    domains: [
      "notion.so",
      "trello.com",
      "asana.com",
      "slack.com",
      "todoist.com",
      "clickup.com",
      "airtable.com",
      "calendar.google.com",
      "docs.google.com",
      "drive.google.com",
      "sheets.google.com",
      "slides.google.com",
      "keep.google.com",
      "meet.google.com",
      "mail.google.com",
      "gmail.com",
      "outlook.com",
      "office.com",
      "onedrive.live.com",
      "dropbox.com",
      "canva.com",
      "miro.com",
      "monday.com",
      "evernote.com",
      "zoom.us",
      "teams.microsoft.com"
    ],
    keywords: [
      "productivity",
      "workflow",
      "calendar",
      "notes",
      "meeting",
      "spreadsheet",
      "presentation",
      "document",
      "email",
      "إنتاجية",
      "مهام"
    ],
    contextual: ["schedule", "reminder", "plan", "organize", "تنظيم"]
  },
  {
    category: "Social Media",
    domains: [
      "facebook.com",
      "twitter.com",
      "x.com",
      "instagram.com",
      "linkedin.com",
      "tiktok.com",
      "reddit.com",
      "pinterest.com",
      "snapchat.com",
      "threads.net",
      "whatsapp.com",
      "telegram.org",
      "discord.com",
      "messenger.com",
      "tumblr.com",
      "mastodon.social",
      "quora.com"
    ],
    keywords: [
      "social media",
      "profile",
      "feed",
      "followers",
      "chat",
      "message",
      "تواصل اجتماعي"
    ],
    contextual: ["share", "community", "follow", "group", "دردشة"]
  },
  {
    category: "Media & Entertainment",
    domains: [
      "youtube.com",
      "netflix.com",
      "spotify.com",
      "twitch.tv",
      "hulu.com",
      "disneyplus.com",
      "soundcloud.com",
      "primevideo.com",
      "imdb.com",
      "vimeo.com",
      "hbomax.com",
      "max.com",
      "crunchyroll.com",
      "deezer.com",
      "anghami.com",
      "shahid.net",
      "tv.apple.com"
    ],
    keywords: [
      "video",
      "movie",
      "music",
      "stream",
      "series",
      "anime",
      "podcast",
      "فيلم",
      "مسلسل",
      "اغاني"
    ],
    contextual: ["watch", "episode", "playlist", "trailer", "حلقة"]
  },
  {
    category: "Reading & Knowledge",
    domains: [
      "medium.com",
      "wikipedia.org",
      "wikihow.com",
      "britannica.com",
      "nytimes.com",
      "theguardian.com",
      "bbc.com",
      "cnn.com",
      "reuters.com",
      "forbes.com",
      "techcrunch.com",
      "wired.com",
      "substack.com",
      "goodreads.com",
      "arxiv.org",
      "jstor.org"
    ],
    keywords: [
      "article",
      "blog",
      "research",
      "book",
      "news",
      "magazine",
      "مقال",
      "كتاب"
    ],
    contextual: ["read", "story", "journal", "paper", "قراءة"]
  },
  {
    category: "Shopping & E-Commerce",
    domains: [
      "amazon.com",
      "ebay.com",
      "aliexpress.com",
      "etsy.com",
      "noon.com",
      "shein.com",
      "temu.com",
      "walmart.com",
      "target.com",
      "bestbuy.com",
      "costco.com",
      "ikea.com",
      "wayfair.com",
      "zara.com",
      "hm.com",
      "nike.com",
      "jumia.com",
      "shopify.com"
    ],
    keywords: ["shop", "store", "cart", "deal", "buy", "تسوق", "متجر"],
    contextual: ["discount", "sale", "order", "delivery", "price", "شحن"]
  },
  {
    category: "Finance & Business",
    domains: [
      "paypal.com",
      "stripe.com",
      "chase.com",
      "bankofamerica.com",
      "wellsfargo.com",
      "coinbase.com",
      "binance.com",
      "wise.com",
      "revolut.com",
      "venmo.com",
      "mint.com",
      "robinhood.com",
      "fidelity.com",
      "vanguard.com",
      "quickbooks.intuit.com",
      "xero.com",
      "bloomberg.com",
      "wsj.com",
      "cnbc.com"
    ],
    keywords: [
      "finance",
      "invoice",
      "budget",
      "invest",
      "bank",
      "loan",
      "credit",
      "مالية",
      "استثمار"
    ],
    contextual: ["payment", "tax", "crypto", "stock", "ضريبة"]
  }
]

function domainMatchesRule(domain: string, ruleDomains: string[]): boolean {
  return ruleDomains.some(
    (ruleDomain) => domain === ruleDomain || domain.endsWith(`.${ruleDomain}`)
  )
}

function scoreForRule(
  rule: CategoryRule,
  haystack: string,
  domain: string
): number {
  let score = 0

  if (domainMatchesRule(domain, rule.domains)) score += SCORE_WEIGHTS.domain

  for (const keyword of rule.keywords) {
    if (haystack.includes(normalizeMatchText(keyword)))
      score += SCORE_WEIGHTS.keyword
  }

  for (const modifier of rule.contextual) {
    if (haystack.includes(normalizeMatchText(modifier)))
      score += SCORE_WEIGHTS.contextual
  }

  return score
}

export interface ClassificationResult {
  category: CategoryType
  score: number
}

// Scores `title`/`domain` against every category rule and returns the
// highest-scoring one, or "Uncategorized" if nothing clears MIN_SCORE.
export function classifyBookmark(
  title: string,
  domain: string
): ClassificationResult {
  const haystack = normalizeMatchText(`${title} ${domain}`)

  let best: ClassificationResult = { category: "Uncategorized", score: 0 }

  for (const rule of CATEGORY_RULES) {
    const score = scoreForRule(rule, haystack, domain)
    if (score > best.score) best = { category: rule.category, score }
  }

  return best.score >= MIN_SCORE
    ? best
    : { category: "Uncategorized", score: best.score }
}
