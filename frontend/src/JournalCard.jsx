import CoverPlaceholder from './ui/CoverPlaceholder'
import { DeleteIcon, DetailsIcon, EditIcon, PlusIcon, StarIcon, ViewJournalIcon } from './ui/icons'

/**
 * One journal on the homepage grid. `index` alternates the tilt so the grid
 * looks hand-placed.
 */
export function JournalCard({
  scrapbook,
  index,
  onView,
  onEdit,
  onEditDetails,
  onDelete,
  onPrefetchViewer,
  onPrefetchEditor,
  onPrefetchJournal,
}) {
  const pageCount = scrapbook.page_count || 1
  const year = scrapbook.created_at ? new Date(scrapbook.created_at).getFullYear() : null
  const subtitle = [scrapbook.destination, year].filter(Boolean).join(' • ')
  const isOdd = index % 2 === 1
  const label = scrapbook.title || 'journal'

  // The whole card opens the viewer, so inner buttons must not bubble up to it
  const stop = (fn) => (e) => {
    e.stopPropagation()
    fn()
  }

  return (
    <div
      onClick={() => onView(scrapbook)}
      onMouseEnter={() => {
        onPrefetchViewer?.()
        onPrefetchJournal?.(scrapbook)
      }}
      className={`polaroid-card bg-parchment rounded-xl shadow-md hover:shadow-xl border border-beige-dark p-4 relative top-0 hover:-top-1 group cursor-pointer transition-[top,box-shadow] duration-300 flex flex-col ${
        isOdd ? 'rotate-[1deg]' : 'rotate-[-1deg]'
      }`}
    >
      <div
        className={`w-20 h-5 washi-tape absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 ${
          isOdd ? 'rotate-[3deg]' : 'rotate-[-2deg]'
        }`}
      ></div>

      <button
        type="button"
        onClick={stop(() => onDelete(scrapbook.id))}
        aria-label={`Delete ${label}`}
        className="absolute top-3 right-3 z-20 w-7 h-7 rounded-full bg-red-100 hover:bg-red-200 text-red-700 text-xs font-bold flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-xs cursor-pointer"
        title="Delete Journal"
      >
        <DeleteIcon size={14} weight="bold" />
      </button>

      <div className="relative aspect-4/3 rounded-lg overflow-hidden bg-stone-200 mb-3">
        {scrapbook.cover_image_url ? (
          <img
            src={scrapbook.cover_image_url}
            alt={scrapbook.title}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
            style={{ objectPosition: 'center 30%' }}
          />
        ) : (
          <CoverPlaceholder />
        )}
        <span className="absolute top-2 left-2 bg-maroon/90 text-white font-mono text-[10px] px-2 py-0.5 rounded shadow-xs">
          {pageCount} {pageCount === 1 ? 'PAGE' : 'PAGES'}
        </span>

        <span className="absolute bottom-2 left-2 bg-sage/90 text-white font-mono text-[9px] px-2 py-0.5 rounded shadow-xs inline-flex items-center gap-1">
          <StarIcon size={10} weight="fill" />
          <span>MY SCRAPBOOK</span>
        </span>
      </div>

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-serif font-bold text-lg text-maroon-dark group-hover:text-terracotta transition-colors truncate">
            {scrapbook.title}
          </h3>
          {subtitle && <p className="text-xs text-stone-500 font-sans truncate">{subtitle}</p>}
        </div>
        <div className="passport-stamp text-[8px] w-10 h-10 p-0 leading-none shrink-0 border-sage text-sage rotate-[-6deg]">
          <span>EXPLORA</span>
        </div>
      </div>

      {scrapbook.description && (
        <p className="font-sans text-sm text-stone-600 mt-2 leading-relaxed line-clamp-2 break-words">
          "{scrapbook.description}"
        </p>
      )}

      <div className="mt-auto pt-3">
        <div className="pt-3 border-t border-dashed border-beige-dark flex items-center justify-between gap-2">
          <button
            type="button"
            onMouseEnter={onPrefetchViewer}
            onFocus={onPrefetchViewer}
            onClick={stop(() => onView(scrapbook))}
            aria-label={`View ${label}`}
            className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-maroon hover:text-terracotta cursor-pointer"
          >
            <ViewJournalIcon size={15} weight="duotone" />
            <span>View Journal</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={stop(() => onEditDetails(scrapbook))}
              aria-label={`Edit details of ${label}`}
              title="Edit name, destination, description & cover"
              className="w-7 h-7 rounded-full bg-beige-medium hover:bg-maroon hover:text-white text-maroon-dark flex items-center justify-center transition-colors cursor-pointer"
            >
              <DetailsIcon size={14} weight="bold" />
            </button>
            <button
              type="button"
              onMouseEnter={onPrefetchEditor}
              onFocus={onPrefetchEditor}
              onClick={stop(() => onEdit(scrapbook))}
              aria-label={`Edit pages of ${label}`}
              title="Edit pages"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-beige-medium hover:bg-maroon hover:text-white text-maroon-dark text-xs font-mono font-semibold transition-colors cursor-pointer"
            >
              <EditIcon size={13} weight="bold" />
              <span>Edit</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/** The dashed "Create New Journal" tile at the end of the grid */
export function NewJournalCard({ onClick }) {
  return (
    <div
      onClick={onClick}
      className="border-2 border-dashed border-beige-dark rounded-xl p-8 flex flex-col items-center justify-center text-center bg-parchment/50 hover:bg-parchment hover:border-terracotta transition-all duration-200 cursor-pointer min-h-[280px] group"
    >
      <div className="w-12 h-12 rounded-full bg-beige-medium group-hover:bg-terracotta/10 flex items-center justify-center text-terracotta text-xl mb-3 shadow-xs font-bold transition-transform group-hover:scale-110">
        <PlusIcon size={20} weight="bold" />
      </div>
      <h4 className="font-serif font-bold text-maroon-dark text-base group-hover:text-terracotta transition-colors">
        Create New Journal
      </h4>
      <p className="font-handwriting text-base text-stone-500 mt-1 max-w-[200px]">
        Start a new freeform canvas with polaroids, washi tape & stickers.
      </p>
    </div>
  )
}
