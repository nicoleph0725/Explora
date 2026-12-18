/**
 * The bookplate on the journal's first page: name, destination and description.
 *
 * The page is a fixed 760x520, so the plate widens and the description's type
 * shrinks as the text gets longer. The backend caps descriptions at 600
 * characters; the line clamp is only a safety net for very long words or many
 * line breaks.
 */
function descriptionStyle(length) {
  if (length <= 140) return { plate: 'max-w-md', text: 'text-base' }
  if (length <= 320) return { plate: 'max-w-lg', text: 'text-[15px]' }
  return { plate: 'max-w-xl', text: 'text-sm' }
}

export default function JournalTitlePlate({ title, destination, description }) {
  const { plate, text } = descriptionStyle(description?.length ?? 0)

  return (
    <div
      className={`w-full ${plate} border-2 border-double border-gold/60 bg-parchment/90 px-10 py-7 rounded-xs shadow-md`}
    >
      <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-gold-dark mb-2">
        Ex Libris • Explora Archives
      </p>
      <h2 className="font-serif text-2xl font-bold text-maroon-dark leading-snug break-words line-clamp-2">
        {title || 'Untitled'}
      </h2>
      {destination && (
        <p className="font-handwriting text-xl text-terracotta mt-1 break-words line-clamp-1">{destination}</p>
      )}
      {description && (
        <p
          className={`mt-3 font-sans ${text} text-stone-600 leading-relaxed break-words whitespace-pre-line line-clamp-10`}
        >
          {description}
        </p>
      )}
      <div className="mt-4 pt-3 border-t border-dashed border-beige-dark font-mono text-[10px] text-sage uppercase tracking-widest">
        Field Notes &amp; Memories
      </div>
    </div>
  )
}
