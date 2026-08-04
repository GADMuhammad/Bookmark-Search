import { ArrowUpRightIcon, OrganizeIcon } from "./icons"

interface AutoOrganizeRowProps {
  shortcutLabel: string
  onTrigger: () => void
}

// Swaps into the footer in place of GoogleFallbackRow while the shortcut
// modifier (⌘/Ctrl) is held — same "hold modifier to reveal a different
// action" pattern used by the delete↔edit swap on each BookmarkRow.
export function AutoOrganizeRow({
  shortcutLabel,
  onTrigger
}: AutoOrganizeRowProps) {
  return (
    <div className="bm-google-footer">
      <a
        className="bm-google-row bm-google-row--enabled bm-organize-row"
        href="#"
        onClick={(event) => {
          event.preventDefault()
          onTrigger()
        }}>
        <span className="bm-organize-accent" />
        <span className="bm-google-chip">
          <OrganizeIcon />
        </span>
        <span className="bm-google-label">Auto-Organize Bookmarks</span>
        <span className="bm-badge">{shortcutLabel}</span>
        <span className="bm-google-arrow">
          <ArrowUpRightIcon />
        </span>
      </a>
    </div>
  )
}
