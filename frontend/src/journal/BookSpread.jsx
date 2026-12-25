import { memo, useEffect, useRef } from 'react'
import { PAGE_HEIGHT, PAGE_WIDTH } from '../scrapbook/elements/elementBox'
import JournalPage from './JournalPage'
import { COVER_X, COVER_Y } from './useBookLayout'
import { useSwipeToTurn } from './useSwipeToTurn'

const PRELOAD_RADIUS = 3

/**
 * Downloads and decodes the photos on nearby pages before you flip to them, so
 * they're ready the moment the turning page shows them (no white flash).
 * The decoded images are kept in a ref so the browser doesn't throw them away.
 */
function usePreloadNearbyImages(pages, currentPageIndex) {
  const cache = useRef(new Map())

  useEffect(() => {
    const wanted = new Set()
    const from = Math.max(0, currentPageIndex - PRELOAD_RADIUS)
    const to = Math.min(pages.length - 1, currentPageIndex + PRELOAD_RADIUS)
    for (let i = from; i <= to; i++) {
      for (const el of pages[i]?.elements || []) {
        if (el.imageUrl) wanted.add(el.imageUrl)
        if (el.posterUrl) wanted.add(el.posterUrl)
      }
    }

    for (const url of wanted) {
      if (cache.current.has(url)) continue
      const img = new Image()
      img.src = url
      img.decode?.().catch(() => {})
      cache.current.set(url, img)
    }
    // Forget images that are now far away, to keep memory low on phones
    for (const url of cache.current.keys()) {
      if (!wanted.has(url)) cache.current.delete(url)
    }
  }, [pages, currentPageIndex])
}

/**
 * Renders the hardcover journal spread with leather cover, stacked page edges,
 * spine seam, ribbon bookmark, and 3D page-turn animation.
 *
 * On upright phones the book is `isStacked`: held sideways, with the spine across the
 * middle. Pages flip up and land above it, so the turned page stays on screen.
 */
function BookSpread({
  pages,
  isStacked,
  scale,
  currentPageIndex,
  leftIndex,
  rightIndex,
  getSpreadIndices,
  turnState,
  beginDrag,
  endDrag,
  journalTitle,
  journalDestination,
  journalDescription,
  onOpenMedia,
}) {
  const totalPages = pages.length
  const bookRef = useRef(null)
  const swipeHandlers = useSwipeToTurn({ bookRef, isStacked, turnState, beginDrag, endDrag })
  usePreloadNearbyImages(pages, currentPageIndex)

  const pageAt = (idx) => (idx !== null && idx >= 0 && idx < totalPages ? pages[idx] : null)

  // Determine static underneath pages and flipping leaf faces during a turn
  let baseLeftIdx = leftIndex
  let baseRightIdx = rightIndex
  let flipFrontIdx = null
  let flipBackIdx = null
  let flipDirection = null

  if (turnState) {
    flipDirection = turnState.direction
    const fromSpread = getSpreadIndices(turnState.fromSpread)
    const toSpread = getSpreadIndices(turnState.toSpread)

    if (flipDirection === 'next') {
      baseLeftIdx = fromSpread.leftIndex
      baseRightIdx = toSpread.rightIndex
      flipFrontIdx = fromSpread.rightIndex
      flipBackIdx = toSpread.leftIndex
    } else {
      baseLeftIdx = toSpread.leftIndex
      baseRightIdx = fromSpread.rightIndex
      flipFrontIdx = fromSpread.leftIndex
      flipBackIdx = toSpread.rightIndex
    }
  }

  // Turn finished but the leaf is still on screen for a moment: show the destination
  // pages underneath it, so removing the leaf next changes nothing visible
  if (turnState?.settled) {
    baseLeftIdx = leftIndex
    baseRightIdx = rightIndex
  }

  const spreadWidth = isStacked ? PAGE_WIDTH : PAGE_WIDTH * 2
  const spreadHeight = isStacked ? PAGE_HEIGHT * 2 : PAGE_HEIGHT
  const scaledWidth = Math.round((spreadWidth + COVER_X) * scale)
  const scaledHeight = Math.round((spreadHeight + COVER_Y) * scale)
  const firstSide = isStacked ? 'top' : 'left'
  const secondSide = isStacked ? 'bottom' : 'right'

  // Pages are only clickable (to open media) while nothing is turning
  const renderPage = (idx, side, interactive = !turnState) => (
    <JournalPage
      page={pageAt(idx)}
      pageIndex={idx}
      totalPages={totalPages}
      side={side}
      journalTitle={journalTitle}
      journalDestination={journalDestination}
      journalDescription={journalDescription}
      onOpenMedia={interactive ? onOpenMedia : undefined}
      interactive={interactive}
    />
  )

  // The turning sheet: `front` shows the page being turned away, `back` the page it reveals
  const renderFlipLeaf = (className, front, back) => (
    <div aria-hidden="true" className={`journal-flip-leaf ${className}`}>
      <div className="journal-flip-face journal-flip-front">{front}</div>
      <div className="journal-flip-face journal-flip-back">{back}</div>
    </div>
  )

  const isNext = flipDirection === 'next'

  return (
    <div
      ref={bookRef}
      {...swipeHandlers}
      style={{ width: scaledWidth, height: scaledHeight }}
      className="journal-book relative flex items-center justify-center select-none"
    >
      <div
        style={{
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
        }}
        className="journal-hardcover relative shrink-0"
      >
        {/* Ribbon Bookmark hanging from the top of the book */}
        <div
          aria-hidden="true"
          className="journal-ribbon"
          style={{
            left: isStacked ? '36px' : 'calc(50% - 11px)',
          }}
        />

        <div
          style={{ width: spreadWidth, height: spreadHeight }}
          className={`journal-perspective relative flex items-stretch rounded-xs ${
            isStacked ? 'journal-stacked flex-col' : ''
          } ${turnState?.dragging ? 'journal-dragging' : ''}`}
        >
          {/* Left (or top) Static Page */}
          <div className="relative overflow-hidden" style={{ width: PAGE_WIDTH, height: PAGE_HEIGHT }}>
            {renderPage(baseLeftIdx, firstSide)}
            {turnState && (
              <div
                aria-hidden="true"
                className={`journal-under-shadow ${isNext ? 'journal-under-shadow-left' : 'journal-under-shadow-reveal'}`}
              />
            )}
          </div>

          {/* Right (or bottom) Static Page */}
          <div className="relative overflow-hidden" style={{ width: PAGE_WIDTH, height: PAGE_HEIGHT }}>
            {renderPage(baseRightIdx, secondSide)}
            {turnState && (
              <div
                aria-hidden="true"
                className={`journal-under-shadow ${isNext ? 'journal-under-shadow-reveal' : 'journal-under-shadow-right'}`}
              />
            )}
          </div>

          {/* Center Spine Seam with Dashed Gold Thread */}
          <div aria-hidden="true" className="journal-spine-seam" />

          {turnState &&
            renderFlipLeaf(
              isNext ? 'journal-flip-next' : 'journal-flip-prev',
              renderPage(flipFrontIdx, isNext ? secondSide : firstSide, false),
              renderPage(flipBackIdx, isNext ? firstSide : secondSide, false)
            )}
        </div>
      </div>
    </div>
  )
}

export default memo(BookSpread)
