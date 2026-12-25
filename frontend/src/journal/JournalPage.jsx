import { memo, useCallback } from 'react'
import ElementContent from '../scrapbook/elements/ElementContent'
import { getElementBoxStyle, PAGE_HEIGHT, PAGE_WIDTH } from '../scrapbook/elements/elementBox'
import { MEDIA_ELEMENT_TYPES } from '../scrapbook/elements/elementRegistry'
import { getPatternBg } from '../scrapbook/utils/canvasPatterns'
import GoldDust from './GoldDust'
import JournalTitlePlate from './JournalTitlePlate'

const JournalPageElement = memo(function JournalPageElement({ el, order, pageNum, interactive, onOpenMedia }) {
  const isMedia = MEDIA_ELEMENT_TYPES.has(el.type)
  const canOpen = Boolean(interactive && isMedia && onOpenMedia)

  const handleOpen = useCallback(() => {
    onOpenMedia?.(el, pageNum)
  }, [onOpenMedia, el, pageNum])

  return (
    <div style={{ ...getElementBoxStyle(el), '--order': order }}>
      <div className={`w-full h-full ${canOpen ? 'journal-print' : ''}`}>
        <ElementContent el={el} editable={false} onOpenMedia={canOpen ? handleOpen : undefined} />
      </div>
      {canOpen && <GoldDust />}
    </div>
  )
})

/**
 * Renders a single 760x520 journal page read-only, or an endpaper/blank leaf
 * when `page` is null.
 *
 * `side` ('left' | 'right', or 'top' | 'bottom' when stacked) controls the spine crease shadow and
 * page-number placement.
 */
function JournalPage({
  page,
  pageIndex,
  totalPages,
  side = 'right',
  journalTitle,
  journalDestination,
  journalDescription,
  onOpenMedia,
  interactive = true,
}) {
  const creaseClass = `journal-spine-${side}`

  // Inside front cover (endpaper) or trailing blank endpaper leaf
  if (!page) {
    const isFrontEndpaper = side === 'left' || side === 'top'
    return (
      <div
        style={{ width: PAGE_WIDTH, height: PAGE_HEIGHT }}
        className={`relative overflow-hidden select-none journal-endpaper ${creaseClass}`}
      >
        {isFrontEndpaper && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center pointer-events-none">
            <JournalTitlePlate title={journalTitle} destination={journalDestination} description={journalDescription} />
          </div>
        )}
      </div>
    )
  }

  const pageNum = page.pageNumber ?? (typeof pageIndex === 'number' ? pageIndex + 1 : 1)
  const elements = page.elements || []

  return (
    <div
      style={{
        ...getPatternBg(page.bgPattern, page.bgColor),
        width: PAGE_WIDTH,
        height: PAGE_HEIGHT,
      }}
      // `isolate`: element zIndexes (which grow with every element added in the editor)
      // stay inside this page instead of painting over the flipping leaf (z-index 40)
      className={`relative isolate overflow-hidden select-none ${creaseClass}`}
    >
      {/* Page Number Stamp */}
      <div
        className={`absolute bottom-3 ${
          side === 'left' ? 'left-4' : 'right-4'
        } font-mono text-[11px] text-stone-400/80 tracking-widest pointer-events-none select-none z-20`}
      >
        PAGE {pageNum} OF {totalPages}
      </div>

      {/* Read-only Elements */}
      {elements.map((el, index) => (
        <JournalPageElement
          key={el.id}
          el={el}
          order={elements.slice(0, index).filter(({ type }) => MEDIA_ELEMENT_TYPES.has(type)).length}
          pageNum={pageNum}
          interactive={interactive}
          onOpenMedia={onOpenMedia}
        />
      ))}
    </div>
  )
}

export default memo(JournalPage)

