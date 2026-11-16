import EditableText from './EditableText'

export default function LuggageTagElement({ el, editable, onUpdate }) {
  const bg = el.bgColor || '#F2EAE1'
  const accent = el.color || '#722F37'
  const code = el.code ?? 'HND'
  const notes = el.text ?? el.notes ?? 'Tokyo Haneda\nPriority Baggage'

  return (
    <div className="relative w-full h-full select-none flex flex-col items-center">
      {/* String loop above eyelet */}
      <svg
        viewBox="0 0 60 24"
        className="w-10 h-4 -mb-2 z-20 pointer-events-none overflow-visible"
      >
        <path
          d="M 30 20 C 14 6, 46 6, 30 20"
          fill="none"
          stroke="#A68B63"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      <div
        style={{ backgroundColor: bg, color: accent }}
        className="luggage-tag-clip w-full flex-1 shadow-md border border-beige-deep px-3 pt-3 pb-2.5 flex flex-col justify-between relative"
      >
        {/* Reinforced eyelet */}
        <div className="w-4 h-4 rounded-full border-2 border-gold-dark bg-stone-800/80 mx-auto mb-1 shadow-inner" />

        {/* Destination Airport Code */}
        <div
          style={{ borderColor: accent }}
          className="border-y-2 py-1 text-center"
        >
          <div className="font-mono text-[7px] tracking-widest uppercase opacity-75">DESTINATION</div>
          <EditableText
            value={code}
            editable={editable}
            onChange={(val) => onUpdate?.({ code: val })}
            className="font-mono text-2xl font-bold tracking-widest leading-none"
          />
        </div>

        {/* Ruled lines with Caveat notes */}
        <div
          style={{
            backgroundImage: 'repeating-linear-gradient(to bottom, transparent 0 19px, rgba(166, 139, 99, 0.35) 19px 20px)',
          }}
          className="flex-1 mt-1.5 pt-0.5 flex flex-col"
        >
          <EditableText
            value={notes}
            editable={editable}
            onChange={(text) => onUpdate?.({ text })}
            className="font-handwriting text-base font-semibold leading-[20px] text-stone-800 flex-1"
          />
        </div>

        <div className="font-mono text-[7px] tracking-widest uppercase text-center opacity-60 pt-1">
          EXPLORA AIRWAYS • CLAIM TAG
        </div>
      </div>
    </div>
  )
}
