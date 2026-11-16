import EditableText from './EditableText'

export default function FilmStripElement({ el, editable, onUpdate }) {
  const caption = el.caption ?? el.text ?? 'ROLL 04 • ASAKUSA DUSK'

  return (
    <div
      style={{ backgroundColor: '#231F1E' }}
      className="film-sprockets relative w-full h-full rounded-xs shadow-lg py-3 px-2.5 flex flex-col justify-between select-none overflow-hidden"
    >
      {/* Top frame numbers */}
      <div
        style={{ color: '#C5A880' }}
        className="flex justify-around font-mono text-[8px] tracking-widest opacity-85 leading-none"
      >
        <span>13A</span>
        <span>▸ 14</span>
        <span>14A</span>
      </div>

      {/* 3 Contact Sheet Negatives */}
      <div className="grid grid-cols-3 gap-1.5 flex-1 my-1">
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="rounded-[2px] border border-stone-700/80 bg-gradient-to-br from-stone-800 via-[#382e29] to-stone-900 relative overflow-hidden flex items-end p-1"
          >
            <svg viewBox="0 0 60 40" className="absolute inset-0 w-full h-full opacity-35 pointer-events-none">
              <circle cx={18 + idx * 10} cy="13" r="5" fill="#C5A880" />
              <path d="M0 36 L18 18 L34 30 L48 20 L60 36 Z" fill="#A68B63" />
            </svg>
          </div>
        ))}
      </div>

      {/* Editable film edge caption */}
      <EditableText
        value={caption}
        editable={editable}
        onChange={(val) => onUpdate?.({ caption: val, text: val })}
        style={{ color: '#C5A880' }}
        className="font-mono text-[9px] font-bold tracking-widest uppercase text-center truncate leading-none"
      />
    </div>
  )
}
