import { useEffect, useRef } from "react"

import type { AutoOrganizeDryRunResult } from "~lib/autoOrganize"

import { SpinnerIcon } from "./icons"

interface AutoOrganizeModalProps {
  result: AutoOrganizeDryRunResult
  isApplying: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function AutoOrganizeModal({
  result,
  isApplying,
  onConfirm,
  onCancel
}: AutoOrganizeModalProps) {
  const confirmButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    confirmButtonRef.current?.focus()
  }, [])

  // Capture phase so the modal's Enter/Esc win over popup.tsx's own global
  // shortcut handler (search-clear on Esc, etc.) while the modal is open.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (isApplying) return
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

        <div className="bm-modal-groups">
          {result.groups.map((group) => (
            <div key={group.category} className="bm-modal-group">
              <span className="bm-modal-group-name">📁 {group.category}</span>
              <span className="bm-modal-group-count">{group.items.length}</span>
            </div>
          ))}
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
          immediately.
        </p>

        <div className="bm-modal-actions">
          <button
            type="button"
            className="bm-modal-btn bm-modal-btn--ghost"
            onClick={onCancel}
            disabled={isApplying}>
            Cancel <span className="bm-badge">Esc</span>
          </button>
          <button
            ref={confirmButtonRef}
            type="button"
            className="bm-modal-btn bm-modal-btn--primary"
            onClick={onConfirm}
            disabled={isApplying || keptCount === 0}>
            {isApplying ? (
              <>
                <SpinnerIcon /> Organizing...
              </>
            ) : (
              <>
                Confirm &amp; Apply <span className="bm-badge">Enter</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
