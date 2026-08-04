// Deterministic, local Weighted Scoring Engine used by "Auto-Organize
// Bookmarks" to classify a bookmark into a category from its title and
// domain — no network calls, no ML model, just rules + weights so results
// are reproducible and instant even across thousands of bookmarks.

export type CategoryType =
  | "Social Media"
  | "Courses & Learning"
  | "Developer Tools"
  | "AI Platforms"
  | "Productivity & Tools"
  | "Google Products"
  | "Jobs & Career"
  | "Shopping & E-Commerce"
  | "Media & Entertainment"
  | "Reading & Knowledge"
  | "Religious"
  | "Finance & Business"
  | "Uncategorized"

// Display order for the dry-run preview modal (Uncategorized always last,
// see autoOrganize.ts).
export const CATEGORY_ORDER: Exclude<CategoryType, "Uncategorized">[] = [
  "Developer Tools",
  "AI Platforms",
  "Courses & Learning",
  "Productivity & Tools",
  "Google Products",
  "Jobs & Career",
  "Social Media",
  "Media & Entertainment",
  "Reading & Knowledge",
  "Religious",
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
export const MIN_SCORE = 2

interface CategoryRule {
  category: Exclude<CategoryType, "Uncategorized">
  domains: string[]
  keywords: string[]
  contextual: string[]
}

// Character-class-based Arabic normalization. Arabic has no letter casing,
// so `/i` is meaningless for it — spelling variants (e.g. أ/إ/آ/ا, ة/ه,
// ي/ى) and optional diacritics (تشكيل) are what actually cause missed
// matches, so they're stripped/folded to one canonical form here instead.
const ARABIC_DIACRITICS = /[ً-ْـ]/g
const ARABIC_ALEF = /[أإآا]/g
const ARABIC_TEH_HEH = /[ةه]/g
const ARABIC_YEH = /[ييى]/g

export function normalizeArabic(text: string): string {
  return text
    .replace(ARABIC_DIACRITICS, "")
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
      "jira.com",
      "nextjs.org",
      "react.dev",
      "reactjs.org",
      "tailwindcss.com",
      "shadcn.com",
      "ui.shadcn.com",
      "radix-ui.com",
      "framer.com",
      "tanstack.com",
      "vitejs.dev",
      "plasmo.com",
      "lucide.dev",
      "svgl.app",
      "bundlephobia.com",
      "css-tricks.com",
      "smashingmagazine.com",
      "hashnode.dev",
      "web.dev",
      "typescriptlang.org",
      "expressjs.com",
      "nestjs.com",
      "prisma.io",
      "drizzle.team",
      "graphql.org",
      "uiverse.io",
      "fontawesome.com",
      "color-hex.com",
      "vercel.app",
      "bun.sh",
      "raycast.com",
      "crxjs.dev",
      "mantine.dev",
      "gsap.com",
      "zod.dev",
      "authjs.dev",
      "exercism.org",
      "unsplash.com",
      "monkeytype.com",
      "hostinger.com"
    ],
    keywords: [
      "react",
      "HTML",
      "CSS",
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
      "CS50",
      "frontend",
      "backend",
      "machine learning",
      "nextjs",
      "next.js",
      "vite",
      "supabase",
      "shadcn",
      "radix",
      "framer",
      "motion",
      "tanstack",
      "zustand",
      "redux",
      "plasmo",
      "component",
      "components",
      "hooks",
      "cheatsheet",
      "regex",
      "svg",
      "icons",
      "ui",
      "ux",
      "design system",
      "extension",
      "manifest",
      "vscode",
      "prettier",
      "eslint",
      "json",
      "authentication",
      "mockup",
      "resize",
      "open source",
      "software",
      "technology",
      "برمجة",
      "مبرمج",
      "مكتبة برمجية",
      "Chrome Extension",
      "Chrome"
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
      "docs",
      "doc",
      "documentation",
      "guide",
      "template",
      "starter",
      "boilerplate",
      "generator",
      "tool",
      "utility",
      "دالة",
      "كود",
      "أداة",
      "Chrome Extension",
      "Chrome"
    ]
  },
  {
    category: "AI Platforms",
    domains: [
      "chatgpt.com",
      "openai.com",
      "claude.ai",
      "claude.com",
      "anthropic.com",
      "gemini.google.com",
      "bard.google.com",
      "perplexity.ai",
      "poe.com",
      "character.ai",
      "huggingface.co",
      "midjourney.com",
      "copilot.microsoft.com",
      "grok.com",
      "x.ai",
      "mistral.ai",
      "deepseek.com",
      "paperpal.com"
    ],
    keywords: [
      "chatgpt",
      "gemini",
      "claude",
      "copilot",
      "perplexity",
      "midjourney",
      "chatbot",
      "llm",
      "grammar checker",
      "writing assistant",
      "ذكاء اصطناعي"
    ],
    contextual: ["prompt", "assistant", "generative"]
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
      "Computer Science",
      "freecodecamp.org",
      "codecademy.com",
      "brilliant.org",
      "duolingo.com",
      "masterclass.com",
      "scholar.google.com",
      "frontendmasters.com",
      "egghead.io",
      "scrimba.com",
      "zerotomastery.io",
      "cambly.com",
      "maximilian-schwarzmueller.com",
      "jonas.io",
      "domestika.org",
      "creativelive.com",
      "tutsplus.com",
      "schoolofmotion.com",
      "gd-workshop.com",
      "thefutur.com",
      "drawabox.com",
      "proko.com",
      "interaction-design.org",
      "cgmasteracademy.com",
      "behance.net",
      "dribbble.com"
    ],
    keywords: [
      "course",
      "tutorial",
      "bootcamp",
      "lesson",
      "learn",
      "learning",
      "graphic",
      "design",
      "graphic design",
      "illustration",
      "typography",
      "branding",
      "photoshop",
      "illustrator",
      "motion design",
      "digital art",
      "academy",
      "education",
      "university",
      "mentor",
      "school",
      "دورة",
      "دورات",
      "تعلم",
      "تعليم",
      "دراسة",
      "مدرسة",
      "أكاديمي",
      "ادرس",
      "الدراسة",
      "تصميم جرافيك",
      "جرافيك",
      "تصميم",
      "رسم",
      "كورس"
    ],
    contextual: ["lecture", "quiz", "certificate", "module", "drawing", "شرح"]
  },
  {
    category: "Productivity & Tools",
    domains: [
      "notion.so",
      "notion.com",
      "trello.com",
      "asana.com",
      "slack.com",
      "todoist.com",
      "clickup.com",
      "airtable.com",
      "outlook.com",
      "office.com",
      "onedrive.live.com",
      "dropbox.com",
      "canva.com",
      "miro.com",
      "monday.com",
      "evernote.com",
      "zoom.us",
      "teams.microsoft.com",
      "loom.com"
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
      "dashboard",
      "convert",
      "pdf",
      "إنتاجية",
      "مهام"
    ],
    contextual: ["schedule", "reminder", "plan", "organize", "تنظيم"]
  },
  {
    category: "Google Products",
    // "google.com" alone covers every *.google.com subdomain (Docs, Drive,
    // mail.google.com, Sheets, Slides, Keep, Meet, Calendar, Maps,
    // Translate, Gemini, Photos, Play, ...) via domainMatchesRule's
    // endsWith(".google.com") check. gmail.com is a separate apex domain
    // so it's listed explicitly. Earlier, more specific rules (Courses'
    // scholar.google.com, Developer Tools' cloud/firebase.google.com)
    // still win ties since CATEGORY_RULES is scored in array order.
    domains: ["google.com", "gmail.com"],
    keywords: [
      "google maps",
      "google translate",
      "google gemini",
      "google earth"
    ],
    contextual: []
  },
  {
    category: "Jobs & Career",
    domains: [
      "glassdoor.com",
      "indeed.com",
      "wellfound.com",
      "greenhouse.io",
      "bayt.com",
      "gulftalent.com",
      "flowcv.com",
      "ziprecruiter.com",
      "monster.com"
    ],
    keywords: [
      "jobs",
      "job search",
      "career",
      "careers",
      "hiring",
      "resume",
      "recruiter",
      "وظائف",
      "توظيف"
    ],
    contextual: ["cv", "salary", "interview", "applicant"]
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
      "qabilah.com",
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
      "subtitle",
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
      "dictionary",
      "مقال",
      "كتاب",
      "للنشر والتوزيع",
      "المعرفة",
      "كتب"
    ],
    contextual: ["read", "story", "journal", "paper", "قراءة"]
  },
  {
    category: "Religious",
    domains: [
      "islamqa.info",
      "islamweb.net",
      "dorar.net",
      "binbaz.org.sa",
      "islamway.net",
      "quran.com",
      "sunnah.com",
      "islamhouse.com"
    ],
    keywords: [
      "islamic",
      "muslim",
      "quran",
      "sheikh",
      "halal",
      "fiqh",
      "fatwa",
      "hadith",
      "الشيخ",
      "للشيخ",
      "قرآن",
      "القرآن",
      "إسلامي",
      "فقه",
      "فتوى",
      "شرعي",
      "شرعية",
      "خطيب",
      "ابن باز",
      "بن باز",
      "بن عثيمين",
      "ابن عثيمين",
      "الله"
    ],
    contextual: ["mosque", "prayer", "دعاء", "صلاة", "دين"]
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
    keywords: ["store", "cart", "deal", "buy", "تسوق", "متجر", "محل", "shop"],
    contextual: [
      "discount",
      "sale",
      "order",
      "delivery",
      "price",
      "شحن",
      "shop"
    ]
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
      "pricing",
      "billing",
      "مالية",
      "استثمار",
      "اقتصاد"
    ],
    contextual: ["payment", "tax", "crypto", "stock", "ضريبة"]
  }
]

function stripWww(domain: string): string {
  return domain.replace(/^www\./, "")
}

function domainMatchesRule(domain: string, ruleDomains: string[]): boolean {
  const normalizedDomain = stripWww(domain)
  return ruleDomains.some((ruleDomain) => {
    const normalizedRuleDomain = stripWww(ruleDomain)
    return (
      normalizedDomain === normalizedRuleDomain ||
      normalizedDomain.endsWith(`.${normalizedRuleDomain}`)
    )
  })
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
