import { useEffect, useRef, useState } from "react"

import type { AutoOrganizeDryRunResult, ProposedItem } from "~lib/autoOrganize"
import { getDomain, getFaviconUrl } from "~lib/favicon"

import { ChevronRightIcon, FaviconFallbackIcon, SpinnerIcon } from "./icons"

interface AutoOrganizeModalProps {
  result: AutoOrganizeDryRunResult
  isApplying: boolean
  onConfirm: () => void
  onCancel: () => void
}

function ExpandedItemRow({ item }: { item: ProposedItem }) {
  const [iconFailed, setIconFailed] = useState(false)

  return (
    <div className="bm-modal-item">
      <span className="bm-modal-item-favicon">
        {iconFailed ? (
          <FaviconFallbackIcon />
        ) : (
          <img
            className="bm-modal-item-favicon-img"
            src={getFaviconUrl(item.url)}
            alt=""
            onError={() => setIconFailed(true)}
          />
        )}
      </span>
      <span className="bm-modal-item-text">
        <span className="bm-modal-item-title" dir="auto">
          {item.title}
        </span>
        <span className="bm-modal-item-domain">{getDomain(item.url)}</span>
      </span>
    </div>
  )
}

export function AutoOrganizeModal({
  result,
  isApplying,
  onConfirm,
  onCancel
}: AutoOrganizeModalProps) {
  const confirmButtonRef = useRef<HTMLButtonElement>(null)
  const groupsScrollRef = useRef<HTMLDivElement>(null)
  const groupRowRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const [expandedCategoryId, setExpandedCategoryId] = useState<string | null>(
    null
  )

  useEffect(() => {
    // preventScroll: without it, focusing a button near the bottom of the
    // category list makes the browser auto-scroll the modal down to reveal
    // it, hiding the title and top categories the instant the modal opens.
    confirmButtonRef.current?.focus({ preventScroll: true })
    if (groupsScrollRef.current) groupsScrollRef.current.scrollTop = 0
  }, [])

  useEffect(() => {
    if (!expandedCategoryId) return
    groupRowRefs.current
      .get(expandedCategoryId)
      ?.scrollIntoView({ behavior: "smooth", block: "nearest" })
  }, [expandedCategoryId])

  // Capture phase so the modal's Enter/Esc win over popup.tsx's own global
  // shortcut handler (search-clear on Esc, etc.) while the modal is open.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (isApplying) return

      // A focused category toggle owns Enter/Space itself (native <button>
      // activation expands/collapses it) — don't let that also confirm/cancel
      // the whole modal underneath it.
      if (
        (event.target as HTMLElement | null)?.closest(".bm-modal-group-toggle")
      ) {
        return
      }

      if (event.key === "Enter" && keptCount > 0) {
        event.preventDefault()
        event.stopPropagation()
        onConfirm()
      } else if (event.key === "Escape") {
        event.preventDefault()
        event.stopPropagation()
        onCancel()
      }
    }
    window.addEventListener("keydown", handleKeyDown, true)
    return () => window.removeEventListener("keydown", handleKeyDown, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isApplying, onConfirm, onCancel])

  const keptCount = result.groups.reduce(
    (sum, group) => sum + group.items.length,
    0
  )

  function toggleCategory(category: string) {
    setExpandedCategoryId((prev) => (prev === category ? null : category))
  }

  return (
    <div
      className="bm-modal-overlay"
      role="presentation"
      onClick={() => !isApplying && onCancel()}>
      <div
        className="bm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bm-organize-title"
        onClick={(event) => event.stopPropagation()}>
        <h2 id="bm-organize-title" className="bm-modal-title">
          Auto-Organize Bookmarks
        </h2>
        <p className="bm-modal-subtitle">
          {keptCount} bookmark{keptCount === 1 ? "" : "s"} reviewed into{" "}
          {result.groups.length} folder{result.groups.length === 1 ? "" : "s"}.
        </p>

        <div className="bm-modal-groups" ref={groupsScrollRef}>
          {result.groups.map((group) => {
            const isExpanded = expandedCategoryId === group.category
            return (
              <div
                key={group.category}
                className="bm-modal-group"
                ref={(el) => {
                  if (el) groupRowRefs.current.set(group.category, el)
                  else groupRowRefs.current.delete(group.category)
                }}>
                <button
                  type="button"
                  className="bm-modal-group-toggle"
                  aria-expanded={isExpanded}
                  onClick={() => toggleCategory(group.category)}>
                  <span
                    className={`bm-modal-group-chevron${isExpanded ? " bm-modal-group-chevron--expanded" : ""}`}>
                    <ChevronRightIcon />
                  </span>
                  <span className="bm-modal-group-name">
                    📁 {group.category}
                  </span>
                  <span className="bm-modal-group-count">
                    {group.items.length}
                  </span>
                </button>

                {isExpanded && (
                  <div className="bm-modal-group-items">
                    {group.items.map((item) => (
                      <ExpandedItemRow key={item.id} item={item} />
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {result.duplicatesCount > 0 && (
          <p className="bm-modal-duplicates">
            {result.duplicatesCount} duplicate link
            {result.duplicatesCount === 1 ? "" : "s"} detected and will be
            merged.
          </p>
        )}

        <p className="bm-modal-warning">
          Review the new layout before applying. Action will reorganize folders
          immediately. This action cannot be undone.
        </p>

        <div className="bm-modal-actions">
          <button
            type="button"
            className="bm-modal-btn bm-modal-btn--ghost"
            onClick={onCancel}
            disabled={isApplying}>
            <span className="bm-modal-btn-label">Cancel</span>
            <span className="bm-badge">Esc</span>
          </button>
          <button
            ref={confirmButtonRef}
            type="button"
            className="bm-modal-btn bm-modal-btn--primary"
            onClick={onConfirm}
            disabled={isApplying || keptCount === 0}>
            {isApplying ? (
              <>
                <SpinnerIcon />
                <span className="bm-modal-btn-label">Organizing...</span>
              </>
            ) : (
              <>
                <span className="bm-modal-btn-label">Confirm &amp; Apply</span>
                <span className="bm-badge">Enter</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
