import EditableText from './EditableText'

export default function PostmarkElement({ el, editable, onUpdate }) {
  const color = el.color || '#2C4A5E'
  const city = el.city ?? 'SHANGHAI'
  const date = el.date ?? '24 JUL 2026'

  return (
    <div
      style={{ color, mixBlendMode: 'multiply' }}
      className="relative w-full h-full flex items-center select-none opacity-85"
    >
      <svg
        viewBox="0 0 220 80"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        {/* Circular cancellation dial */}
        <circle cx="42" cy="40" r="35" fill="none" stroke={color} strokeWidth="2.5" />
        <circle cx="42" cy="40" r="29" fill="none" stroke={color} strokeWidth="1.2" strokeDasharray="3 2" />
        <line x1="12" y1="30" x2="72" y2="30" stroke={color} strokeWidth="1.2" />
        <line x1="12" y1="50" x2="72" y2="50" stroke={color} strokeWidth="1.2" />

        {/* 5 wavy cancellation lines */}
        {[16, 28, 40, 52, 64].map((y) => (
          <path
            key={y}
            d={`M 82 ${y} Q 99 ${y - 6}, 116 ${y} T 150 ${y} T 184 ${y} T 214 ${y}`}
            fill="none"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
          />
        ))}
      </svg>

      {/* Editable dial text */}
      <div
        style={{ width: '36%' }}
        className="relative z-10 h-full flex flex-col items-center justify-center text-center font-mono uppercase font-bold px-1"
      >
        <EditableText
          value={city}
          editable={editable}
          onChange={(val) => onUpdate?.({ city: val })}
          className="text-[8px] tracking-wider leading-tight truncate w-full"
        />
        <EditableText
          value={date}
          editable={editable}
          onChange={(val) => onUpdate?.({ date: val })}
          className="text-[7px] tracking-tight leading-tight truncate w-full mt-0.5"
        />
      </div>
    </div>
  )
}
