/**
 * Wraps a photo/video so the journal view can open it in the lightbox.
 * In the editor (no onOpen) it is an inert container.
 */
export default function MediaFrame({ onOpen, label, className = '', children }) {
  if (!onOpen) {
    return <div className={`pointer-events-none ${className}`}>{children}</div>
  }
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={label}
      className={`group/media cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${className}`}
    >
      {children}
    </button>
  )
}
