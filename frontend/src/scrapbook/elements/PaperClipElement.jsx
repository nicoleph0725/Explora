import { useId } from 'react'

const FINISH_STOPS = {
  brass: ['#E8DAC5', '#C5A880', '#8C7048'],
  copper: ['#F0B89E', '#D96B43', '#8A391B'],
  iron: ['#E7E5E4', '#78716C', '#44403C'],
  rose: ['#EBC8C7', '#9C4D58', '#561E25'],
}

export default function PaperClipElement({ el }) {
  const gradId = useId()
  const stops = FINISH_STOPS[el.finish] || FINISH_STOPS.brass

  return (
    <div
      style={{ filter: 'drop-shadow(1px 2px 2px rgba(42, 18, 21, 0.32))' }}
      className="w-full h-full flex items-center justify-center select-none"
    >
      <svg viewBox="0 0 44 110" className="w-full h-full pointer-events-none">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={stops[0]} />
            <stop offset="50%" stopColor={stops[1]} />
            <stop offset="100%" stopColor={stops[2]} />
          </linearGradient>
        </defs>
        <path
          d="M 14 28 L 14 86 C 14 98, 34 98, 34 86 L 34 20 C 34 6, 8 6, 8 20 L 8 76 C 8 86, 26 86, 26 76 L 26 30"
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  )
}
