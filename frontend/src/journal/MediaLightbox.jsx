import { useEffect, useRef } from 'react'
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from '../ui/icons'

/**
 * Archival-mat lightbox for viewing journal photos and videos at ~70% of the viewport.
 * Supports keyboard navigation (Left/Right between media items in page order, Escape to close),
 * locks body scroll while open, and restores focus to the opener on close.
 */
export default function MediaLightbox({ items, currentIndex, onNavigate, onClose }) {
  const closeBtnRef = useRef(null)
  const item = items[currentIndex]
  const total = items.length
  const canPrev = total > 1 && currentIndex > 0
  const canNext = total > 1 && currentIndex < total - 1

  // Lock body scroll and manage focus on open / restore on close
  useEffect(() => {
    const previousActive = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeBtnRef.current?.focus()

    return () => {
      document.body.style.overflow = previousOverflow
      if (previousActive && typeof previousActive.focus === 'function') {
        previousActive.focus()
      }
    }
  }, [])

  // Handle Escape and Left/Right arrow keys exclusively inside the lightbox
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        onClose()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        e.stopPropagation()
        if (canNext) onNavigate(currentIndex + 1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        e.stopPropagation()
        if (canPrev) onNavigate(currentIndex - 1)
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [canNext, canPrev, currentIndex, onClose, onNavigate])

  if (!item) return null

  const { el, pageNumber } = item
  const isVideo = el.type === 'video'
  const caption = el.caption || (isVideo ? 'Untitled film clip' : 'Untitled photograph')

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={caption}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className="journal-lightbox-backdrop fixed inset-0 z-100 flex items-center justify-center p-6 select-none"
    >
      {/* Previous Media Button */}
      {total > 1 && (
        <button
          type="button"
          onClick={() => canPrev && onNavigate(currentIndex - 1)}
          disabled={!canPrev}
          aria-label="Previous media"
          className="journal-wax-btn fixed left-4 sm:left-8 top-1/2 -translate-y-1/2 z-20"
        >
          <ChevronLeftIcon size={22} weight="bold" />
        </button>
      )}

      {/* Archival Mat Frame (~70% viewport max) */}
      <div className="journal-lightbox-mat relative flex flex-col items-center max-w-[88vw] sm:max-w-[76vw]">
        {/* Close Wax-Seal Button */}
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Close media viewer"
          className="journal-wax-btn journal-wax-btn-sm absolute -top-4 -right-4 z-30"
        >
          <CloseIcon size={18} weight="bold" />
        </button>

        {/* Inner Media Container with Four Maroon & Gold Photo Corners */}
        <div className="relative p-1.5 bg-parchment border border-beige-dark/80 shadow-inner">
          <span aria-hidden="true" className="journal-photo-corner journal-photo-corner-tl" />
          <span aria-hidden="true" className="journal-photo-corner journal-photo-corner-tr" />
          <span aria-hidden="true" className="journal-photo-corner journal-photo-corner-bl" />
          <span aria-hidden="true" className="journal-photo-corner journal-photo-corner-br" />

          {isVideo ? (
            <video
              key={el.id || el.videoUrl}
              src={el.videoUrl}
              poster={el.posterUrl || undefined}
              preload="metadata"
              controls
              autoPlay
              playsInline
              className="block max-w-[70vw] max-h-[68vh] w-auto h-auto object-contain bg-stone-950 rounded-2xs"
            />
          ) : (
            <img
              key={el.id || el.imageUrl}
              src={el.imageUrl}
              alt={caption}
              decoding="async"
              className="block max-w-[70vw] max-h-[68vh] w-auto h-auto object-contain rounded-2xs"
            />
          )}
        </div>

        {/* Mat Footer: Handwritten Caption Left, Mono Metadata Right */}
        <div className="w-full pt-3.5 px-1 flex items-baseline justify-between gap-6">
          <p className="font-handwriting text-2xl text-maroon-dark font-semibold leading-tight truncate">
            {caption}
          </p>
          <span className="font-mono text-xs text-sage uppercase tracking-wider shrink-0">
            Page {pageNumber} • {currentIndex + 1} of {total}
          </span>
        </div>
      </div>

      {/* Next Media Button */}
      {total > 1 && (
        <button
          type="button"
          onClick={() => canNext && onNavigate(currentIndex + 1)}
          disabled={!canNext}
          aria-label="Next media"
          className="journal-wax-btn fixed right-4 sm:right-8 top-1/2 -translate-y-1/2 z-20"
        >
          <ChevronRightIcon size={22} weight="bold" />
        </button>
      )}
    </div>
  )
}
