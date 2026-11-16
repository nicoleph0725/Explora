export default function CompassRoseElement({ el }) {
  const color = el.color || '#2C4A5E'
  const accent = el.accent || '#C5A880'

  return (
    <div className="relative w-full h-full flex items-center justify-center select-none">
      <svg viewBox="0 0 120 120" className="w-full h-full pointer-events-none">
        {/* Outer degree rings */}
        <circle cx="60" cy="60" r="54" fill="none" stroke={color} strokeWidth="1.5" opacity="0.7" />
        <circle cx="60" cy="60" r="48" fill="none" stroke={color} strokeWidth="1" strokeDasharray="2 3" opacity="0.6" />

        {/* Degree ticks every 30deg */}
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
          <line
            key={deg}
            x1="60"
            y1="6"
            x2="60"
            y2="11"
            stroke={color}
            strokeWidth={deg % 90 === 0 ? '1.8' : '1'}
            transform={`rotate(${deg} 60 60)`}
          />
        ))}

        {/* Diagonal secondary points (NE, SE, SW, NW) */}
        {[45, 135, 225, 315].map((deg) => (
          <g key={deg} transform={`rotate(${deg} 60 60)`}>
            <polygon points="60,22 66,60 60,54" fill={accent} stroke={color} strokeWidth="0.9" />
            <polygon points="60,22 54,60 60,54" fill="#FAF6F0" stroke={color} strokeWidth="0.9" />
          </g>
        ))}

        {/* Cardinal primary points (N, E, S, W) with alternating filled/hollow facets */}
        {[0, 90, 180, 270].map((deg) => (
          <g key={deg} transform={`rotate(${deg} 60 60)`}>
            <polygon points="60,14 68,60 60,52" fill={color} stroke={color} strokeWidth="0.9" />
            <polygon points="60,14 52,60 60,52" fill="#FAF6F0" stroke={color} strokeWidth="0.9" />
          </g>
        ))}

        <circle cx="60" cy="60" r="4" fill={accent} stroke={color} strokeWidth="1.2" />

        {/* Playfair cardinal labels */}
        <text x="60" y="13" textAnchor="middle" fill={color} fontSize="9" fontFamily="Playfair Display, serif" fontWeight="bold">
          N
        </text>
        <text x="111" y="63" textAnchor="middle" fill={color} fontSize="8" fontFamily="Playfair Display, serif" fontWeight="bold">
          E
        </text>
        <text x="60" y="115" textAnchor="middle" fill={color} fontSize="8" fontFamily="Playfair Display, serif" fontWeight="bold">
          S
        </text>
        <text x="9" y="63" textAnchor="middle" fill={color} fontSize="8" fontFamily="Playfair Display, serif" fontWeight="bold">
          W
        </text>
      </svg>
    </div>
  )
}
