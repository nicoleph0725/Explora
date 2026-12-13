import { memo, useCallback } from 'react'
import ElementContent from '../scrapbook/elements/ElementContent'
import { getElementBoxStyle, PAGE_HEIGHT, PAGE_WIDTH } from '../scrapbook/elements/elementBox'
import { MEDIA_ELEMENT_TYPES } from '../scrapbook/elements/elementRegistry'
import { getPatternBg } from '../scrapbook/utils/canvasPatterns'

const JournalPageElement = memo(function JournalPageElement({ el, pageNum, interactive, onOpenMedia }) {
  const isMedia = MEDIA_ELEMENT_TYPES.has(el.type)
  const canOpen = Boolean(interactive && isMedia && onOpenMedia)

  const handleOpen = useCallback(() => {
    onOpenMedia?.(el, pageNum)
  }, [onOpenMedia, el, pageNum])

  return (
    <div style={getElementBoxStyle(el)}>
      <ElementContent el={el} editable={false} onOpenMedia={canOpen ? handleOpen : undefined} />
    </div>
  )
})

/**
 * Renders a single 760x520 journal page read-only, or an endpaper/blank leaf
 * when `page` is null.
 *
 * `side` ('left' | 'right' | 'single') controls the spine crease shadow and
 * page-number placement.
 */
function JournalPage({
  page,
  pageIndex,
  totalPages,
  side = 'right',
  journalTitle,
  journalDestination,
  onOpenMedia,
  interactive = true,
}) {
  const creaseClass =
    side === 'left'
      ? 'journal-spine-left'
      : side === 'right'
      ? 'journal-spine-right'
      : 'journal-spine-left'

  // Inside front cover (endpaper) or trailing blank endpaper leaf
  if (!page) {
    const isFrontEndpaper = side === 'left'
    return (
      <div
        style={{ width: PAGE_WIDTH, height: PAGE_HEIGHT }}
        className={`relative overflow-hidden select-none journal-endpaper ${creaseClass}`}
      >
        {isFrontEndpaper && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-12 text-center pointer-events-none">
            <div className="border-2 border-double border-gold/60 bg-parchment/90 px-10 py-8 rounded-xs shadow-md max-w-sm">
              <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-gold-dark mb-2">
                Ex Libris • Explora Archives
              </p>
              <h2 className="font-serif text-2xl font-bold text-maroon-dark leading-snug">
                {journalTitle || 'Travel Journal'}
              </h2>
              {journalDestination && (
                <p className="font-handwriting text-xl text-terracotta mt-1">
                  {journalDestination}
                </p>
              )}
              <div className="mt-4 pt-3 border-t border-dashed border-beige-dark font-mono text-[10px] text-sage uppercase tracking-widest">
                Field Notes &amp; Memories
              </div>
            </div>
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
        ...getPatternBg(page.bgPattern, page.bgColor || '#FAF6F0'),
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
      {elements.map((el) => (
        <JournalPageElement
          key={el.id}
          el={el}
          pageNum={pageNum}
          interactive={interactive}
          onOpenMedia={onOpenMedia}
        />
      ))}
    </div>
  )
}

export default memo(JournalPage)

