import EditableText from './EditableText'

function PostageMotif({ motif = 'plane', ink }) {
  switch (motif) {
    case 'mountain':
      return (
        <svg viewBox="0 0 80 50" className="w-full h-11 pointer-events-none">
          <circle cx="58" cy="14" r="6" fill="none" stroke={ink} strokeWidth="1.5" />
          <path d="M6 44 L28 14 L46 38 L56 24 L74 44 Z" fill="none" stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M22 22 L28 14 L34 22 L31 20 L28 23 L25 20 Z" fill={ink} opacity="0.25" />
          <line x1="4" y1="44" x2="76" y2="44" stroke={ink} strokeWidth="1.2" />
        </svg>
      )
    case 'pagoda':
      return (
        <svg viewBox="0 0 80 50" className="w-full h-11 pointer-events-none">
          <line x1="40" y1="4" x2="40" y2="11" stroke={ink} strokeWidth="1.6" />
          <path d="M24 15 Q40 9 56 15" fill="none" stroke={ink} strokeWidth="1.8" />
          <rect x="30" y="15" width="20" height="6" fill="none" stroke={ink} strokeWidth="1.4" />
          <path d="M18 25 Q40 19 62 25" fill="none" stroke={ink} strokeWidth="1.8" />
          <rect x="26" y="25" width="28" height="7" fill="none" stroke={ink} strokeWidth="1.4" />
          <path d="M14 36 Q40 29 66 36" fill="none" stroke={ink} strokeWidth="1.8" />
          <rect x="23" y="36" width="34" height="8" fill="none" stroke={ink} strokeWidth="1.4" />
          <line x1="12" y1="44" x2="68" y2="44" stroke={ink} strokeWidth="1.5" />
        </svg>
      )
    case 'plane':
    default:
      return (
        <svg viewBox="0 0 80 50" className="w-full h-11 pointer-events-none">
          <path
            d="M12 30 L34 23 L26 10 L32 9 L46 20 L64 15 C68 14 70 16 67 19 L50 26 L46 40 L40 41 L41 28 L22 33 L17 39 L13 38 L16 31 Z"
            fill="none"
            stroke={ink}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M8 42 Q26 38 44 42 T72 41" fill="none" stroke={ink} strokeWidth="1" strokeDasharray="3 2" />
        </svg>
      )
  }
}

export default function PostageStampElement({ el, editable, onUpdate }) {
  const tint = el.tint || el.bgColor || '#FAF6F0'
  const ink = el.ink || el.color || '#722F37'
  const header = el.country ?? el.header ?? 'NIPPON • POST'
  const denomination = el.denomination ?? '25¢'

  return (
    <div
      style={{ backgroundColor: tint, color: ink }}
      className="postage-stamp-perforated p-2.5 shadow-md select-none w-full h-full flex flex-col"
    >
      <div
        style={{ borderColor: '#C5A880' }}
        className="border-2 border-double p-1.5 flex-1 flex flex-col justify-between items-center text-center relative overflow-hidden"
      >
        <EditableText
          value={header}
          editable={editable}
          onChange={(country) => onUpdate?.({ country })}
          className="font-mono text-[8px] font-bold uppercase tracking-widest leading-tight w-full"
        />

        <div className="my-auto w-full flex items-center justify-center">
          <PostageMotif motif={el.motif} ink={ink} />
        </div>

        <div className="w-full flex items-baseline justify-between border-t border-gold/50 pt-0.5 px-0.5">
          <span className="font-mono text-[7px] uppercase tracking-wider opacity-75">POSTAGE</span>
          <EditableText
            value={denomination}
            editable={editable}
            onChange={(val) => onUpdate?.({ denomination: val })}
            className="font-serif text-base font-bold leading-none"
          />
        </div>
      </div>
    </div>
  )
}
