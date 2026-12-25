import { memo, useEffect, useRef, useState } from 'react'
import { PAGE_HEIGHT, PAGE_WIDTH } from '../scrapbook/elements/elementBox'
import JournalPage from './JournalPage'

function computeBookScale(isSinglePage) {
  if (typeof window === 'undefined') return 1
  const bookW = (isSinglePage ? PAGE_WIDTH : PAGE_WIDTH * 2) + 48
  const bookH = PAGE_HEIGHT + 44
  const availW = Math.max(280, window.innerWidth - 48)
  const availH = Math.max(260, window.innerHeight - 170)
  const next = Math.min(1, availW / bookW, availH / bookH)
  return Number(next.toFixed(3))
}

/**
 * Computes a scale factor so the open book (2*760 + frame or 1*760 + frame)
 * fits comfortably inside the viewport between header and footer controls.
 */
function useBookScale(isSinglePage) {
  const [scale, setScale] = useState(() => computeBookScale(isSinglePage))

  useEffect(() => {
    const updateScale = () => setScale(computeBookScale(isSinglePage))
    updateScale()
    window.addEventListener('resize', updateScale, { passive: true })
    return () => window.removeEventListener('resize', updateScale)
  }, [isSinglePage])

  return scale
}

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
 * Renders the hardcover journal spread (or single page on narrow viewports)
 * with leather cover, stacked page edges, spine seam, ribbon bookmark, and
 * 3D page-turn animation.
 */
function BookSpread({
  pages,
  isSinglePage,
  prefersReducedMotion,
  currentPageIndex,
  leftIndex,
  rightIndex,
  getSpreadIndices,
  turnState,
  journalTitle,
  journalDestination,
  journalDescription,
  onOpenMedia,
}) {
  const totalPages = pages.length
  const scale = useBookScale(isSinglePage)
  usePreloadNearbyImages(pages, currentPageIndex)

  const pageAt = (idx) => (idx !== null && idx >= 0 && idx < totalPages ? pages[idx] : null)

  // Determine static underneath pages and flipping leaf faces during a turn
  let baseLeftIdx = leftIndex
  let baseRightIdx = rightIndex
  let flipFrontIdx = null
  let flipBackIdx = null
  let flipDirection = null

  if (turnState && !isSinglePage) {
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

  let singleBaseIdx = currentPageIndex
  let singleFlipFrontIdx = null
  let singleFlipBackIdx = null

  if (turnState && isSinglePage) {
    flipDirection = turnState.direction
    if (turnState.direction === 'next') {
      // Current page turns away to the left, revealing the next page underneath
      singleBaseIdx = turnState.toPage
      singleFlipFrontIdx = turnState.fromPage
      singleFlipBackIdx = turnState.toPage
    } else {
      // Previous page swings back in from the left and lands on top of the current page,
      // so the current page stays underneath until the turn finishes
      singleBaseIdx = turnState.fromPage
      singleFlipFrontIdx = turnState.toPage
      singleFlipBackIdx = turnState.toPage
    }
  }

  // Turn finished but the leaf is still on screen for a moment: show the destination
  // pages underneath it, so removing the leaf next changes nothing visible
  if (turnState?.settled) {
    baseLeftIdx = leftIndex
    baseRightIdx = rightIndex
    singleBaseIdx = currentPageIndex
  }

  const spreadWidth = isSinglePage ? PAGE_WIDTH : PAGE_WIDTH * 2
  const scaledWidth = Math.round((spreadWidth + 36) * scale)
  const scaledHeight = Math.round((PAGE_HEIGHT + 28) * scale)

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
      style={{ width: scaledWidth, height: scaledHeight }}
      className="relative flex items-center justify-center select-none"
    >
      <div
        style={{
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
        }}
        className="journal-hardcover relative"
      >
        {/* Ribbon Bookmark hanging from the top-Center spine */}
        <div
          aria-hidden="true"
          className="journal-ribbon"
          style={{
            left: isSinglePage ? '36px' : 'calc(50% - 11px)',
          }}
        />

        {isSinglePage ? (
          <div
            style={{ width: PAGE_WIDTH, height: PAGE_HEIGHT }}
            className={`journal-perspective relative rounded-xs overflow-visible ${
              prefersReducedMotion ? 'transition-opacity duration-200' : ''
            }`}
          >
            {renderPage(singleBaseIdx, 'single')}

            {turnState &&
              renderFlipLeaf(
                `journal-flip-single ${isNext ? 'journal-flip-single-next' : 'journal-flip-single-prev'}`,
                renderPage(singleFlipFrontIdx, 'single', false),
                renderPage(singleFlipBackIdx, 'single', false)
              )}
          </div>
        ) : (
          <div
            style={{ width: PAGE_WIDTH * 2, height: PAGE_HEIGHT }}
            className="journal-perspective relative flex items-stretch rounded-xs"
          >
            {/* Left Static Page */}
            <div className="relative overflow-hidden" style={{ width: PAGE_WIDTH, height: PAGE_HEIGHT }}>
              {renderPage(baseLeftIdx, 'left')}
              {turnState && (
                <div
                  aria-hidden="true"
                  className={`journal-under-shadow ${isNext ? 'journal-under-shadow-left' : 'journal-under-shadow-reveal'}`}
                />
              )}
            </div>

            {/* Right Static Page */}
            <div className="relative overflow-hidden" style={{ width: PAGE_WIDTH, height: PAGE_HEIGHT }}>
              {renderPage(baseRightIdx, 'right')}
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
                renderPage(flipFrontIdx, isNext ? 'right' : 'left', false),
                renderPage(flipBackIdx, isNext ? 'left' : 'right', false)
              )}
          </div>
        )}
      </div>
    </div>
  )
}

export default memo(BookSpread)
