// The mutating half of Auto-Organize: takes the AutoOrganizeDryRunResult the
// user already confirmed in the preview modal and actually rewrites the
// bookmark tree. Every chrome.bookmarks write here is intentionally
// sequential-in-batches (see BATCH_SIZE) so a 1000+ bookmark library doesn't
// fire hundreds of concurrent API calls at once.

import type { AutoOrganizeDryRunResult } from "~lib/autoOrganize"

const BATCH_SIZE = 20

export type AutoOrganizePhase = "creating-folders" | "moving" | "cleaning-up"

export interface AutoOrganizeApplyProgress {
  phase: AutoOrganizePhase
  completed: number
  total: number
}

async function runInBatches<T>(
  items: T[],
  worker: (item: T) => Promise<void>
): Promise<void> {
  for (let start = 0; start < items.length; start += BATCH_SIZE) {
    const batch = items.slice(start, start + BATCH_SIZE)
    await Promise.all(batch.map(worker))
  }
}

function subtreeHasBookmark(node: chrome.bookmarks.BookmarkTreeNode): boolean {
  if (node.url) return true
  return (node.children ?? []).some(subtreeHasBookmark)
}

// Sweeps every root container (Bookmarks Bar / Other Bookmarks / Mobile
// Bookmarks) for now-empty legacy folders left behind once their bookmarks
// were moved into the new category folders, and removes them. Never touches
// the root containers themselves or the newly created category folders.
async function removeEmptyLegacyFolders(
  protectedFolderIds: Set<string>
): Promise<void> {
  const tree = await chrome.bookmarks.getTree()
  const rootContainers = tree[0]?.children ?? []

  for (const container of rootContainers) {
    const legacyFolders = (container.children ?? []).filter(
      (child) => !child.url && !protectedFolderIds.has(child.id)
    )

    for (const folder of legacyFolders) {
      if (subtreeHasBookmark(folder)) continue
      try {
        await chrome.bookmarks.removeTree(folder.id)
      } catch {
        // Already removed or non-empty by the time we got here — leave it.
      }
    }
  }
}

// Applies a confirmed dry-run: creates one folder per category directly
// under the Bookmarks Bar (reusing an existing same-titled folder if one is
// already there), moves every proposed item into its folder in batches,
// deletes the duplicate bookmarks that the dry-run excluded, then cleans up
// whatever legacy folders were emptied out in the process.
export async function applyAutoOrganize(
  dryRun: AutoOrganizeDryRunResult,
  onProgress?: (progress: AutoOrganizeApplyProgress) => void
): Promise<void> {
  if (typeof chrome === "undefined" || !chrome.bookmarks) return

  const tree = await chrome.bookmarks.getTree()
  const bookmarksBarId = tree[0]?.children?.[0]?.id
  if (!bookmarksBarId) return

  const existingChildren = await chrome.bookmarks.getChildren(bookmarksBarId)
  const existingFolderIdByTitle = new Map(
    existingChildren
      .filter((child) => !child.url)
      .map((child) => [child.title, child.id])
  )

  const categoryFolderIds = new Map<string, string>()
  let foldersDone = 0

  for (const group of dryRun.groups) {
    let folderId = existingFolderIdByTitle.get(group.category)
    if (!folderId) {
      const created = await chrome.bookmarks.create({
        parentId: bookmarksBarId,
        title: group.category
      })
      folderId = created.id
    }
    categoryFolderIds.set(group.category, folderId)

    foldersDone++
    onProgress?.({
      phase: "creating-folders",
      completed: foldersDone,
      total: dryRun.groups.length
    })
  }

  const moves = dryRun.groups.flatMap((group) =>
    group.items.map((item) => ({
      id: item.id,
      folderId: categoryFolderIds.get(group.category)!
    }))
  )

  let movedCount = 0
  await runInBatches(moves, async ({ id, folderId }) => {
    try {
      await chrome.bookmarks.move(id, { parentId: folderId })
    } catch {
      // Bookmark may already be gone (e.g. deleted since the dry-run ran) — skip it.
    }
    movedCount++
    onProgress?.({
      phase: "moving",
      completed: movedCount,
      total: moves.length
    })
  })

  // Everything the dry-run kept as canonical just got moved above; anything
  // else with a url left in the tree is a duplicate the dry-run excluded.
  const keptIds = new Set(moves.map((move) => move.id))
  const freshTree = await chrome.bookmarks.getTree()

  function collectUrlNodes(
    nodes: chrome.bookmarks.BookmarkTreeNode[]
  ): chrome.bookmarks.BookmarkTreeNode[] {
    const result: chrome.bookmarks.BookmarkTreeNode[] = []
    for (const node of nodes) {
      if (node.url) result.push(node)
      if (node.children) result.push(...collectUrlNodes(node.children))
    }
    return result
  }

  const duplicateIds = collectUrlNodes(freshTree)
    .filter((node) => !keptIds.has(node.id))
    .map((node) => node.id)

  await runInBatches(duplicateIds, async (id) => {
    try {
      await chrome.bookmarks.remove(id)
    } catch {
      // Already gone.
    }
  })

  await removeEmptyLegacyFolders(new Set(categoryFolderIds.values()))
  onProgress?.({ phase: "cleaning-up", completed: 1, total: 1 })
}
