import { useMemo, useState, useCallback } from 'react'
import { MEDIA_ELEMENT_TYPES } from '../scrapbook/elements/elementRegistry'
import { createPage } from '../scrapbook/pageFactory'
import LoadingScreen from '../ui/LoadingScreen'
import WorkbenchTexture from '../ui/WorkbenchTexture'
import { ChevronLeftIcon, ChevronRightIcon, EditIcon } from '../ui/icons'
import BookSpread from './BookSpread'
import MediaLightbox from './MediaLightbox'
import { useBookLayout } from './useBookLayout'
import { useJournal } from './useJournal'
import { usePageNavigation } from './usePageNavigation'

/**
 * Collects all media elements across all journal pages in reading order
 * so the lightbox can step through photos and videos sequentially.
 */
function collectJournalMedia(pages) {
  const items = []
  pages.forEach((page, pageIdx) => {
    const pageNumber = page.pageNumber ?? pageIdx + 1
    ;(page.elements || []).forEach((el) => {
      if (MEDIA_ELEMENT_TYPES.has(el.type)) {
        items.push({ el, pageNumber, pageIndex: pageIdx })
      }
    })
  })
  return items
}

function JournalViewerContent({ journal, onBack, onEdit, onPrefetchEdit, backLabel = 'Back to Journals' }) {
  const pages = useMemo(
    () => (journal?.pages?.length ? journal.pages : [createPage(1)]),
    [journal]
  )

  const mediaItems = useMemo(() => collectJournalMedia(pages), [pages])
  const [lightboxIndex, setLightboxIndex] = useState(null)
  const isLightboxOpen = lightboxIndex !== null
  const [hasOpenedMedia, setHasOpenedMedia] = useState(false)

  const { isTouch, isStacked, scale } = useBookLayout()
  const {
    currentPageIndex,
    leftIndex,
    rightIndex,
    getSpreadIndices,
    canPrev,
    canNext,
    hasTurned,
    goNext,
    goPrev,
    beginDrag,
    endDrag,
    turnState,
    pageIndicator,
  } = usePageNavigation({
    pageCount: pages.length,
    disableKeys: isLightboxOpen,
  })

  const showSwipeHint = isTouch && canNext && !hasTurned && !turnState
  const isMediaVisible = mediaItems.some(
    ({ pageIndex }) => pageIndex === leftIndex || pageIndex === rightIndex
  )
  // One tip at a time: how to turn the page first, then that photos and videos open up
  let hintText = null
  if (showSwipeHint) {
    hintText = `Swipe ${isStacked ? 'up' : 'left'} to turn the page`
  } else if (!hasOpenedMedia && isMediaVisible && !turnState) {
    hintText = `${isTouch ? 'Tap' : 'Click'} a photo or video for a closer look`
  }

  // Touch screens swipe instead, but VoiceOver takes over swipes, so keep the buttons for screen readers
  const turnButtonClass = isTouch ? 'sr-only' : 'journal-wax-btn'

  const handleOpenMedia = useCallback(
    (el) => {
      const idx = mediaItems.findIndex((item) => item.el.id === el.id)
      if (idx !== -1) {
        setLightboxIndex(idx)
        setHasOpenedMedia(true)
      }
    },
    [mediaItems]
  )

  return (
    <div className="h-dvh bg-[#23201d] text-beige-light flex flex-col font-sans select-none overflow-hidden relative">
      <WorkbenchTexture />

      {/* Top Bar */}
      <header className="relative z-20 px-5 py-3 flex items-center justify-between border-b border-maroon-dark/80 bg-[#1a1715]/85 backdrop-blur-xs shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label={backLabel}
            className="px-3.5 py-1.5 rounded-full bg-parchment/10 hover:bg-parchment/20 border border-gold/30 text-beige-light font-semibold text-xs transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <ChevronLeftIcon size={14} weight="bold" />
            <span>{backLabel}</span>
          </button>

          <div className="h-4 w-px bg-gold/25 hidden sm:block" />

          <div className="truncate">
            <h1 className="font-serif font-bold text-base sm:text-lg text-parchment truncate">
              {journal.title || 'Travel Journal'}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {!isTouch && (
            <span className="hidden md:inline-block font-mono text-xs text-gold uppercase tracking-widest px-3 py-1 rounded-full bg-maroon-dark/60 border border-gold/25">
              {pageIndicator}
            </span>
          )}

          {onEdit && (
            <button
              type="button"
              onMouseEnter={onPrefetchEdit}
              onFocus={onPrefetchEdit}
              onClick={() => onEdit(journal)}
              aria-label="Edit journal"
              className="px-4 py-1.5 rounded-full bg-maroon hover:bg-maroon-light text-parchment border border-gold/40 font-semibold text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <EditIcon size={14} weight="bold" />
              <span>Edit Journal</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Workbench Area with Book Spread & Wax-Seal Controls */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-2 sm:px-4 py-3 overflow-hidden">
        <BookSpread
          pages={pages}
          isStacked={isStacked}
          scale={scale}
          showSwipeHint={showSwipeHint}
          showMediaHint={!hasOpenedMedia}
          currentPageIndex={currentPageIndex}
          leftIndex={leftIndex}
          rightIndex={rightIndex}
          getSpreadIndices={getSpreadIndices}
          turnState={turnState}
          beginDrag={beginDrag}
          endDrag={endDrag}
          journalTitle={journal.title}
          journalDestination={journal.destination}
          journalDescription={journal.description}
          onOpenMedia={handleOpenMedia}
        />
      </main>

      {/* Bottom Navigation Bar */}
      <footer className="relative z-20 px-6 pb-4 pt-1 flex items-center justify-center gap-5 shrink-0">
        {hintText && (
          <p
            key={hintText}
            className="journal-hint-text absolute -top-4 inset-x-0 text-center text-[11px] [@media(min-height:700px)]:-top-5 [@media(min-height:700px)]:text-sm text-beige-medium/70 pointer-events-none"
          >
            {hintText}
          </p>
        )}
        <button
          type="button"
          onClick={goPrev}
          disabled={!canPrev || Boolean(turnState)}
          aria-label="Previous page"
          className={turnButtonClass}
        >
          <ChevronLeftIcon size={20} weight="bold" />
        </button>

        <div className="min-w-44 text-center px-4 py-1.5 rounded-full bg-[#1a1715]/90 border border-gold/30 shadow-inner">
          <span className="font-mono text-xs text-beige-medium tracking-widest uppercase">
            {pageIndicator}
          </span>
        </div>

        <button
          type="button"
          onClick={goNext}
          disabled={!canNext || Boolean(turnState)}
          aria-label="Next page"
          className={turnButtonClass}
        >
          <ChevronRightIcon size={20} weight="bold" />
        </button>
      </footer>

      {/* Media Lightbox */}
      {isLightboxOpen && (
        <MediaLightbox
          items={mediaItems}
          currentIndex={lightboxIndex}
          onNavigate={setLightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </div>
  )
}

/**
 * Loads the full journal by ID via `useJournal` and renders the read-only book viewer.
 */
export default function JournalViewer({ scrapbook, onBack, onEdit, onPrefetchEdit, backLabel }) {
  const { journal, error } = useJournal(scrapbook)
  if (!journal) return <LoadingScreen error={error} onBack={onBack} />
  return (
    <JournalViewerContent
      key={journal.id}
      journal={journal}
      onBack={onBack}
      onEdit={onEdit}
      backLabel={backLabel}
      onPrefetchEdit={onPrefetchEdit}
    />
  )
}

