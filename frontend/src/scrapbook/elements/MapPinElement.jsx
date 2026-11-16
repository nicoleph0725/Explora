import EditableText from './EditableText'

export default function MapPinElement({ el, editable, onUpdate }) {
  const headColor = el.color || '#D96B43'
  const label = el.label ?? el.text ?? ''
  const hasFlag = Boolean(el.showFlag || label)

  return (
    <div className="relative w-full h-full flex items-center select-none">
      {/* Round thumbtack + needle */}
      <svg
        viewBox="0 0 44 56"
        className={`${hasFlag ? 'w-10 h-full shrink-0' : 'w-full h-full'} pointer-events-none`}
      >
        {/* Drop shadow */}
        <ellipse cx="24" cy="51" rx="7" ry="2.5" fill="rgba(42,18,21,0.28)" />
        {/* Steel needle */}
        <path d="M20 28 L22 51 L24 28 Z" fill="#78716C" />
        {/* Outer tack head */}
        <circle cx="22" cy="18" r="14" fill={headColor} stroke="#4A1B21" strokeWidth="1.5" />
        {/* Inner rim & specular highlight */}
        <circle cx="22" cy="18" r="9" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" />
        <ellipse cx="17" cy="13" rx="4" ry="2.5" transform="rotate(-25 17 13)" fill="rgba(255,255,255,0.45)" />
      </svg>

      {hasFlag && (
        <div
          style={{ borderColor: headColor }}
          className="-ml-2 px-2.5 py-1 bg-parchment border-l-4 border border-beige-dark rounded-r shadow-md flex-1 min-w-0"
        >
          <EditableText
            value={label || 'PINNED SPOT'}
            editable={editable}
            onChange={(val) => onUpdate?.({ label: val, text: val })}
            style={{ color: '#4A1B21' }}
            className="font-mono text-[10px] font-bold uppercase tracking-wider truncate"
          />
        </div>
      )}
    </div>
  )
}
