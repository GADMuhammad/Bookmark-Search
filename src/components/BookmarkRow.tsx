import { useEffect, useRef, useState } from "react"

import type { Bookmark } from "~/lib/bookmarks"
import { getDomain, getFaviconUrl } from "~/lib/favicon"
import { isArabicLocale, isShortcutModifierPressed } from "~/lib/platform"
import { isRtl } from "~/lib/rtl"
import { openUrl } from "~/lib/tabs"

import { ClearIcon, EditIcon, FaviconFallbackIcon } from "./icons"

interface BookmarkRowProps {
  bookmark: Bookmark
  shortcutLabel?: string
  modifierHeld?: boolean
  onDelete: (bookmark: Bookmark) => void
  onRename: (bookmark: Bookmark, title: string) => void
}

function deleteConfirmMessage(title: string): string {
  return isArabicLocale()
    ? `هل تريد حذف "${title}"؟ لا يمكن التراجع عن هذا الإجراء.`
    : `Delete "${title}"? This can't be undone.`
}

// window.confirm() blocks the event loop, which can leave the element the
// user interacted with stuck in :hover (Chrome/WebKit won't re-evaluate it
// until the next real mouse move). Toggling pointer-events forces an
// immediate re-check, so the hover state clears as soon as the dialog closes.
function clearStaleHover(element: HTMLElement) {
  element.blur()
  document.body.style.pointerEvents = "none"
  requestAnimationFrame(() => {
    document.body.style.pointerEvents = ""
  })
}

export function BookmarkRow({
  bookmark,
  shortcutLabel,
  modifierHeld,
  onDelete,
  onRename
}: BookmarkRowProps) {
  const [iconFailed, setIconFailed] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editValue, setEditValue] = useState(bookmark.title)
  const editInputRef = useRef<HTMLInputElement>(null)
  const rowRef = useRef<HTMLAnchorElement>(null)
  // handleEditInputBlur is the single place that resolves an edit (commit or
  // cancel) and closes the input. Enter/Escape resolve by calling .blur()
  // themselves rather than touching isEditing directly, so the input is
  // always unfocused *before* React unmounts it — no unmount can ever
  // trigger a second blur to guard against. This flag only distinguishes
  // "the blur I'm about to synchronously cause via Escape should cancel"
  // from the default (commit) — it's set immediately before, and consumed
  // synchronously by, that same self-triggered .blur() call.
  const cancelOnBlurRef = useRef(false)

  useEffect(() => {
    if (isEditing) {
      editInputRef.current?.focus()
      editInputRef.current?.select()
    }
  }, [isEditing])

  function startEditing() {
    setIsEditing(true)
  }

  // ⌘E/Ctrl+E is a registered browser command, so it's intercepted globally
  // and never reaches this row as a keydown — popup.tsx relays it here as a
  // DOM event on whichever row is currently focused instead. See background.ts.
  useEffect(() => {
    const element = rowRef.current
    if (!element) return
    element.addEventListener("bm:start-edit", startEditing)
    return () => element.removeEventListener("bm:start-edit", startEditing)
  }, [])

  const domain = getDomain(bookmark.url)
  const rtl = isRtl(bookmark.title)
  // to get the last folder in the path, NOT all the path.
  // for example if we have a google bookmark in path: (folder1 >> folder2 >> google.com)
  // we only need (folder2 • google.com)
  const immediateFolder = bookmark.folderPath.at(-1)
  // "Uncategorized" is Auto-Organize's catch-all fallback folder (see
  // category-rules.ts) — it carries no real information, so treat it like
  // having no folder at all rather than showing a redundant label.
  const showFolder =
    Boolean(immediateFolder) && immediateFolder !== "Uncategorized"
  const subtitle = showFolder ? `${immediateFolder} • ${domain}` : domain

  function performDelete(triggerElement: HTMLElement) {
    const confirmed = window.confirm(deleteConfirmMessage(bookmark.title))
    clearStaleHover(triggerElement)
    if (confirmed) onDelete(bookmark)
  }

  function handleDeleteClick(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault()
    event.stopPropagation()
    performDelete(event.currentTarget)
  }

  function handleRowKeyDown(event: React.KeyboardEvent<HTMLAnchorElement>) {
    if (
      !isShortcutModifierPressed(event.nativeEvent) ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }

    const key = event.key.toLowerCase()

    if (key === "d") {
      event.preventDefault()
      performDelete(event.currentTarget)
    } else if (key === "e") {
      // ⌘E/Ctrl+E opens the popup when it's closed (browser-level command);
      // once it's open and a row is focused, reuse the same shortcut to edit.
      event.preventDefault()
      startEditing()
    }
  }

  function handleEditClick(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault()
    event.stopPropagation()
    startEditing()
  }

  function commitEdit() {
    setIsEditing(false)
    const trimmed = editValue.trim()
    if (trimmed && trimmed !== bookmark.title) onRename(bookmark, trimmed)
  }

  function cancelEdit() {
    setEditValue(bookmark.title)
    setIsEditing(false)
  }

  function handleEditInputKeyDown(
    event: React.KeyboardEvent<HTMLInputElement>
  ) {
    // Editing owns all keyboard input while active, so it never leaks up to
    // the row's own shortcut (⌘D) or the popup's global shortcut handler.
    event.stopPropagation()
    if (["Enter", "Escape"].includes(event.key)) {
      event.preventDefault()
      if (event.key === "Escape") cancelOnBlurRef.current = true
      // Resolves via handleEditInputBlur, same path as clicking away.
      event.currentTarget.blur()
    }
  }

  function handleEditInputBlur() {
    if (cancelOnBlurRef.current) {
      cancelOnBlurRef.current = false
      cancelEdit()
    } else commitEdit()
  }

  return (
    <a
      ref={rowRef}
      className={`bm-row${modifierHeld ? " bm-row--modifier-held" : ""}${isEditing ? " bm-row--editing" : ""}`}
      href={bookmark.url}
      onClick={(event) => {
        event.preventDefault()
        if (isEditing) return
        openUrl(bookmark.url)
      }}
      onKeyDown={handleRowKeyDown}>
      <span className="bm-favicon-slot">
        <span
          className={`bm-favicon-chip${iconFailed ? " bm-favicon-chip--fallback" : ""}`}>
          {iconFailed ? (
            <FaviconFallbackIcon />
          ) : (
            <img
              className="bm-favicon-img"
              src={getFaviconUrl(bookmark.url)}
              alt=""
              onError={() => setIconFailed(true)}
            />
          )}
        </span>

        <button
          type="button"
          className="bm-delete-btn"
          aria-label={`Delete "${bookmark.title}"`}
          onClick={handleDeleteClick}
          tabIndex={-1}>
          <ClearIcon />
        </button>

        <button
          type="button"
          className="bm-edit-btn"
          aria-label={`Edit "${bookmark.title}"`}
          onClick={handleEditClick}
          tabIndex={-1}>
          <EditIcon />
        </button>
      </span>

      <span
        className={`bm-text-column ${rtl ? "bm-text-column--rtl" : "bm-text-column--ltr"}`}
        style={{ display: "flex", flexDirection: "column" }}>
        {isEditing ? (
          <input
            ref={editInputRef}
            type="text"
            className="bm-edit-input"
            value={editValue}
            dir="auto"
            onChange={(event) => setEditValue(event.target.value)}
            onKeyDown={handleEditInputKeyDown}
            onBlur={handleEditInputBlur}
            onClick={(event) => event.stopPropagation()}
          />
        ) : (
          <span className="bm-title" dir="auto">
            {bookmark.title}
          </span>
        )}
        <span className="bm-domain" dir={rtl ? "rtl" : "ltr"}>
          {subtitle}
        </span>
      </span>

      {shortcutLabel && <span className="bm-badge">{shortcutLabel}</span>}
    </a>
  )
}
