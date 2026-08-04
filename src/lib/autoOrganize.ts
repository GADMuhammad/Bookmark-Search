// In-memory "dry-run" half of Auto-Organize: flattens the bookmark tree,
// de-duplicates by normalized URL, and buckets everything into categories
// via the Weighted Scoring Engine. Never calls a mutating chrome.bookmarks
// API — see autoOrganizeApply.ts for the part that actually moves things.

import {
  CATEGORY_ORDER,
  classifyBookmark,
  type CategoryType
} from "~constants/category-rules"
import { getDomain } from "~lib/favicon"

export interface ProposedItem {
  id: string
  title: string
  url: string
  currentParentId: string
}

export interface ProposedFolderGroup {
  category: CategoryType
  items: ProposedItem[]
}

export interface AutoOrganizeDryRunResult {
  groups: ProposedFolderGroup[]
  duplicatesCount: number
  totalProcessedCount: number
}

interface FlatBookmark {
  id: string
  title: string
  url: string
  parentId: string
}

function flattenRaw(
  nodes: chrome.bookmarks.BookmarkTreeNode[]
): FlatBookmark[] {
  const result: FlatBookmark[] = []

  for (const node of nodes) {
    if (node.url) {
      result.push({
        id: node.id,
        title: node.title || node.url,
        url: node.url,
        parentId: node.parentId ?? ""
      })
    }
    if (node.children) result.push(...flattenRaw(node.children))
  }

  return result
}

// Normalizes a URL for de-duplication purposes only (never written back to
// Chrome): strips a trailing slash and the www. prefix, since those make two
// bookmarks look distinct to Chrome while being the same page to a user.
export function normalizeUrlForDedupe(url: string): string {
  try {
    const parsed = new URL(url)
    const host = parsed.hostname.replace(/^www\./, "")
    const path = parsed.pathname.replace(/\/+$/, "")
    return `${host}${path}${parsed.search}`.toLowerCase()
  } catch {
    return url.trim().toLowerCase()
  }
}

// Computes the full proposed re-organization without touching any bookmark.
// Later duplicates of a normalized URL are dropped; the first occurrence
// (tree order) is kept as the canonical entry that gets categorized.
export async function runAutoOrganizeDryRun(): Promise<AutoOrganizeDryRunResult> {
  if (typeof chrome === "undefined" || !chrome.bookmarks?.getTree) {
    return { groups: [], duplicatesCount: 0, totalProcessedCount: 0 }
  }

  const tree = await chrome.bookmarks.getTree()
  const flat = flattenRaw(tree)

  const canonicalByUrl = new Map<string, FlatBookmark>()
  let duplicatesCount = 0

  for (const bookmark of flat) {
    const key = normalizeUrlForDedupe(bookmark.url)
    if (canonicalByUrl.has(key)) {
      duplicatesCount++
      continue
    }
    canonicalByUrl.set(key, bookmark)
  }

  const groupMap = new Map<CategoryType, ProposedItem[]>()

  for (const bookmark of canonicalByUrl.values()) {
    const domain = getDomain(bookmark.url)
    const { category } = classifyBookmark(bookmark.title, domain)

    const items = groupMap.get(category) ?? []
    items.push({
      id: bookmark.id,
      title: bookmark.title,
      url: bookmark.url,
      currentParentId: bookmark.parentId
    })
    groupMap.set(category, items)
  }

  const orderedCategories: CategoryType[] = [...CATEGORY_ORDER, "Uncategorized"]
  const groups: ProposedFolderGroup[] = orderedCategories
    .filter((category) => groupMap.has(category))
    .map((category) => ({ category, items: groupMap.get(category)! }))

  return {
    groups,
    duplicatesCount,
    totalProcessedCount: flat.length
  }
}
