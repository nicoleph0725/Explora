import { memo, useEffect, useState } from 'react'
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
  onOpenMedia,
}) {
  const totalPages = pages.length
  const scale = useBookScale(isSinglePage)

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
    singleBaseIdx = turnState.toPage
    singleFlipFrontIdx = turnState.fromPage
    singleFlipBackIdx = turnState.toPage
  }

  const spreadWidth = isSinglePage ? PAGE_WIDTH : PAGE_WIDTH * 2
  const scaledWidth = Math.round((spreadWidth + 36) * scale)
  const scaledHeight = Math.round((PAGE_HEIGHT + 28) * scale)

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
            <JournalPage
              page={pageAt(singleBaseIdx)}
              pageIndex={singleBaseIdx}
              totalPages={totalPages}
              side="single"
              journalTitle={journalTitle}
              journalDestination={journalDestination}
              onOpenMedia={onOpenMedia}
              interactive={!turnState}
            />

            {turnState && (
              <div
                aria-hidden="true"
                className={`journal-flip-leaf journal-flip-single ${
                  flipDirection === 'next' ? 'journal-flip-single-next' : 'journal-flip-single-prev'
                }`}
              >
                <div className="journal-flip-face journal-flip-front">
                  <JournalPage
                    page={pageAt(singleFlipFrontIdx)}
                    pageIndex={singleFlipFrontIdx}
                    totalPages={totalPages}
                    side="single"
                    journalTitle={journalTitle}
                    journalDestination={journalDestination}
                    interactive={false}
                  />
                </div>
                <div className="journal-flip-face journal-flip-back">
                  <JournalPage
                    page={pageAt(singleFlipBackIdx)}
                    pageIndex={singleFlipBackIdx}
                    totalPages={totalPages}
                    side="single"
                    journalTitle={journalTitle}
                    journalDestination={journalDestination}
                    interactive={false}
                  />
                </div>
              </div>
            )}
          </div>
        ) : (
          <div
            style={{ width: PAGE_WIDTH * 2, height: PAGE_HEIGHT }}
            className="journal-perspective relative flex items-stretch rounded-xs"
          >
            {/* Left Static Page */}
            <div className="relative overflow-hidden" style={{ width: PAGE_WIDTH, height: PAGE_HEIGHT }}>
              <JournalPage
                page={pageAt(baseLeftIdx)}
                pageIndex={baseLeftIdx}
                totalPages={totalPages}
                side="left"
                journalTitle={journalTitle}
                journalDestination={journalDestination}
                onOpenMedia={onOpenMedia}
                interactive={!turnState}
              />
              {turnState && (
                <div
                  aria-hidden="true"
                  className={`journal-under-shadow ${
                    flipDirection === 'next' ? 'journal-under-shadow-left' : 'journal-under-shadow-reveal'
                  }`}
                />
              )}
            </div>

            {/* Right Static Page */}
            <div className="relative overflow-hidden" style={{ width: PAGE_WIDTH, height: PAGE_HEIGHT }}>
              <JournalPage
                page={pageAt(baseRightIdx)}
                pageIndex={baseRightIdx}
                totalPages={totalPages}
                side="right"
                journalTitle={journalTitle}
                journalDestination={journalDestination}
                onOpenMedia={onOpenMedia}
                interactive={!turnState}
              />
              {turnState && (
                <div
                  aria-hidden="true"
                  className={`journal-under-shadow ${
                    flipDirection === 'next' ? 'journal-under-shadow-reveal' : 'journal-under-shadow-right'
                  }`}
                />
              )}
            </div>

            {/* Center Spine Seam with Dashed Gold Thread */}
            <div aria-hidden="true" className="journal-spine-seam" />

            {/* 3D Flipping Sheet */}
            {turnState && (
              <div
                aria-hidden="true"
                className={`journal-flip-leaf ${
                  flipDirection === 'next' ? 'journal-flip-next' : 'journal-flip-prev'
                }`}
              >
                <div className="journal-flip-face journal-flip-front">
                  <JournalPage
                    page={pageAt(flipFrontIdx)}
                    pageIndex={flipFrontIdx}
                    totalPages={totalPages}
                    side={flipDirection === 'next' ? 'right' : 'left'}
                    journalTitle={journalTitle}
                    journalDestination={journalDestination}
                    interactive={false}
                  />
                </div>
                <div className="journal-flip-face journal-flip-back">
                  <JournalPage
                    page={pageAt(flipBackIdx)}
                    pageIndex={flipBackIdx}
                    totalPages={totalPages}
                    side={flipDirection === 'next' ? 'left' : 'right'}
                    journalTitle={journalTitle}
                    journalDestination={journalDestination}
                    interactive={false}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default memo(BookSpread)

