import { memo, useEffect, useRef } from 'react'
import { PAGE_HEIGHT, PAGE_WIDTH } from '../scrapbook/elements/elementBox'
import JournalPage from './JournalPage'
import SwipeHint from './SwipeHint'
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
 * On upright phones and tablets the book is `isStacked`: held sideways, with the spine across the
 * middle. Pages flip up and land above it, so the turned page stays on screen.
 *
 * `showSwipeHint` flies a paper plane up the book while the next page lifts, to teach the swipe.
 * `showMediaHint` lifts photos and videos off the page, to show they can be opened.
 */
function BookSpread({
  pages,
  isStacked,
  scale,
  showSwipeHint,
  showMediaHint,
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

  // During a turn, work out which pages lie flat and which are on the two faces of the leaf.
  // Once settled, the destination pages are already underneath the leaf, so removing it
  // changes nothing visible.
  const isNext = turnState?.direction === 'next'
  let baseLeftIdx = leftIndex
  let baseRightIdx = rightIndex
  let flipFrontIdx = null
  let flipBackIdx = null

  if (turnState) {
    const from = getSpreadIndices(turnState.fromSpread)
    const to = getSpreadIndices(turnState.toSpread)
    flipFrontIdx = isNext ? from.rightIndex : from.leftIndex
    flipBackIdx = isNext ? to.leftIndex : to.rightIndex
    if (!turnState.settled) {
      baseLeftIdx = (isNext ? from : to).leftIndex
      baseRightIdx = (isNext ? to : from).rightIndex
    }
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

  // The two pages lying flat. `isRevealed`: the turning leaf is lifting off this page
  const renderBasePage = (idx, side, isRevealed, className = '') => (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ width: PAGE_WIDTH, height: PAGE_HEIGHT }}
    >
      {renderPage(idx, side)}
      {turnState && (
        <div
          aria-hidden="true"
          className={`journal-under-shadow ${isRevealed ? 'journal-under-shadow-reveal' : 'journal-under-shadow-sweep'}`}
        />
      )}
    </div>
  )

  return (
    <div
      ref={bookRef}
      {...swipeHandlers}
      style={{ width: scaledWidth, height: scaledHeight }}
      className="journal-book relative flex items-center justify-center select-none"
    >
      <div
        style={{
          '--book-scale': scale,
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
          } ${turnState?.dragging ? 'journal-dragging' : ''} ${showSwipeHint ? 'journal-swipe-hint' : ''} ${showMediaHint ? 'journal-media-hint' : ''}`}
        >
          {renderBasePage(baseLeftIdx, firstSide, !isNext)}
          {renderBasePage(baseRightIdx, secondSide, isNext, 'journal-next-page')}

          {/* Center Spine Seam with Dashed Gold Thread */}
          <div aria-hidden="true" className="journal-spine-seam" />

          {/* The turning leaf: the page being turned away, with the page it reveals on its back */}
          {turnState && (
            <div
              aria-hidden="true"
              className={`journal-flip-leaf ${isNext ? 'journal-flip-next' : 'journal-flip-prev'}`}
            >
              <div className="journal-flip-face journal-flip-front">
                {renderPage(flipFrontIdx, isNext ? secondSide : firstSide, false)}
              </div>
              <div className="journal-flip-face journal-flip-back">
                {renderPage(flipBackIdx, isNext ? firstSide : secondSide, false)}
              </div>
            </div>
          )}

          {showSwipeHint && <SwipeHint />}
        </div>
      </div>
    </div>
  )
}

export default memo(BookSpread)
