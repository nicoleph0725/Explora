import EditableText from './EditableText'
import { STAMP_SAFE_BOXES, useFitText } from './useFitText'

function buildScallopedPath(cx = 100, cy = 100, outerR = 92, innerR = 83, lobes = 20) {
  const pts = []
  const step = (Math.PI * 2) / lobes
  for (let i = 0; i < lobes; i++) {
    const a1 = i * step
    const aMid = a1 + step * 0.5
    const a2 = (i + 1) * step
    const x1 = (cx + innerR * Math.cos(a1)).toFixed(1)
    const y1 = (cy + innerR * Math.sin(a1)).toFixed(1)
    const cpx = (cx + (outerR + 5) * Math.cos(aMid)).toFixed(1)
    const cpy = (cy + (outerR + 5) * Math.sin(aMid)).toFixed(1)
    const x2 = (cx + innerR * Math.cos(a2)).toFixed(1)
    const y2 = (cy + innerR * Math.sin(a2)).toFixed(1)
    if (i === 0) pts.push(`M ${x1} ${y1}`)
    pts.push(`Q ${cpx} ${cpy} ${x2} ${y2}`)
  }
  pts.push('Z')
  return pts.join(' ')
}

const SCALLOPED_PATH = buildScallopedPath()

function StampSvgFrame({ shape = 'circle', color }) {
  switch (shape) {
    case 'oval':
      return (
        <>
          <ellipse cx="100" cy="100" rx="94" ry="70" fill="none" stroke={color} strokeWidth="5" />
          <ellipse
            cx="100"
            cy="100"
            rx="84"
            ry="60"
            fill="none"
            stroke={color}
            strokeWidth="1.8"
            strokeDasharray="6 4"
          />
          {/* Airplane at apex */}
          <path
            d="M100 39 L103 46 L113 48 L103 51 L102 57 L105 59 L100 58 L95 59 L98 57 L97 51 L87 48 L97 46 Z"
            fill={color}
          />
          <text x="100" y="152" textAnchor="middle" fill={color} fontSize="11" fontFamily="monospace">
            ★  •  ★
          </text>
        </>
      )

    case 'rect':
      return (
        <>
          <rect x="8" y="14" width="184" height="172" rx="8" fill="none" stroke={color} strokeWidth="5" />
          <rect x="16" y="22" width="168" height="156" rx="4" fill="none" stroke={color} strokeWidth="1.6" />
          <line x1="16" y1="48" x2="184" y2="48" stroke={color} strokeWidth="1.8" />
          <line x1="16" y1="152" x2="184" y2="152" stroke={color} strokeWidth="1.8" />
          <circle cx="26" cy="35" r="3" fill={color} />
          <circle cx="174" cy="35" r="3" fill={color} />
          <circle cx="26" cy="165" r="3" fill={color} />
          <circle cx="174" cy="165" r="3" fill={color} />
          <text x="100" y="39" textAnchor="middle" fill={color} fontSize="10" fontFamily="monospace" fontWeight="bold" letterSpacing="3">
            ★ POSTAL SEAL ★
          </text>
          <text x="100" y="169" textAnchor="middle" fill={color} fontSize="9" fontFamily="monospace" letterSpacing="2">
            OFFICIAL ENTRY
          </text>
        </>
      )

    case 'double-ring':
      return (
        <>
          <circle cx="100" cy="100" r="92" fill="none" stroke={color} strokeWidth="5" />
          <circle cx="100" cy="100" r="84" fill="none" stroke={color} strokeWidth="1.6" />
          <path d="M 32 56 A 76 76 0 0 1 168 56" fill="none" stroke={color} strokeWidth="1.6" strokeDasharray="5 3" />
          <path d="M 168 144 A 76 76 0 0 1 32 144" fill="none" stroke={color} strokeWidth="1.6" strokeDasharray="5 3" />
          <line x1="12" y1="56" x2="188" y2="56" stroke={color} strokeWidth="2.5" />
          <line x1="12" y1="144" x2="188" y2="144" stroke={color} strokeWidth="2.5" />
          <text x="100" y="42" textAnchor="middle" fill={color} fontSize="12" fontFamily="monospace">
            ★  ★  ★
          </text>
          <text x="100" y="166" textAnchor="middle" fill={color} fontSize="12" fontFamily="monospace">
            ★  ★  ★
          </text>
        </>
      )

    case 'hexagon':
      return (
        <>
          <polygon
            points="100,8 186,54 186,146 100,192 14,146 14,54"
            fill="none"
            stroke={color}
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <polygon
            points="100,19 175,60 175,140 100,181 25,140 25,60"
            fill="none"
            stroke={color}
            strokeWidth="1.6"
            strokeDasharray="6 4"
            strokeLinejoin="round"
          />
          <text x="100" y="42" textAnchor="middle" fill={color} fontSize="11" fontFamily="monospace">
            ★ VISA ★
          </text>
          <text x="100" y="166" textAnchor="middle" fill={color} fontSize="11" fontFamily="monospace">
            • • •
          </text>
        </>
      )

    case 'diamond':
      return (
        <>
          <polygon
            points="100,6 194,100 100,194 6,100"
            fill="none"
            stroke={color}
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <polygon
            points="100,19 181,100 100,181 19,100"
            fill="none"
            stroke={color}
            strokeWidth="1.6"
            strokeDasharray="5 3.5"
            strokeLinejoin="round"
          />
          <text x="100" y="46" textAnchor="middle" fill={color} fontSize="11" fontFamily="monospace">
            ★
          </text>
          <text x="100" y="162" textAnchor="middle" fill={color} fontSize="11" fontFamily="monospace">
            ★
          </text>
        </>
      )

    case 'triangle':
      return (
        <>
          <path
            d="M 100 12 L 190 176 Q 194 186 182 186 L 18 186 Q 6 186 10 176 Z"
            fill="none"
            stroke={color}
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d="M 100 28 L 176 174 L 24 174 Z"
            fill="none"
            stroke={color}
            strokeWidth="1.6"
            strokeDasharray="5 3.5"
            strokeLinejoin="round"
          />
          <text x="100" y="62" textAnchor="middle" fill={color} fontSize="12" fontFamily="monospace">
            ★
          </text>
        </>
      )

    case 'scalloped':
      return (
        <>
          <path d={SCALLOPED_PATH} fill="none" stroke={color} strokeWidth="3.5" strokeLinejoin="round" />
          <circle cx="100" cy="100" r="76" fill="none" stroke={color} strokeWidth="2.2" />
          <circle
            cx="100"
            cy="100"
            r="68"
            fill="none"
            stroke={color}
            strokeWidth="1.4"
            strokeDasharray="4 3"
          />
          <text x="100" y="49" textAnchor="middle" fill={color} fontSize="10" fontFamily="monospace">
            ★  •  ★
          </text>
          <text x="100" y="158" textAnchor="middle" fill={color} fontSize="10" fontFamily="monospace">
            ★  •  ★
          </text>
        </>
      )

    case 'circle':
    default:
      return (
        <>
          <circle cx="100" cy="100" r="92" fill="none" stroke={color} strokeWidth="5.5" />
          <circle cx="100" cy="100" r="83" fill="none" stroke={color} strokeWidth="1.5" />
          <circle
            cx="100"
            cy="100"
            r="73"
            fill="none"
            stroke={color}
            strokeWidth="1.6"
            strokeDasharray="5 4"
          />
          <text x="100" y="45" textAnchor="middle" fill={color} fontSize="11" fontFamily="monospace">
            ★  ★  ★
          </text>
          <text x="100" y="164" textAnchor="middle" fill={color} fontSize="11" fontFamily="monospace">
            ★
          </text>
        </>
      )
  }
}

export default function StampElement({ el, editable, onUpdate }) {
  const color = el.color || '#587B66'
  const shape = el.shape || 'circle'
  const width = el.width || 140
  const height = el.height || 140
  const safeBox = STAMP_SAFE_BOXES[shape] || STAMP_SAFE_BOXES.circle

  const { safeW, safeH, measureRef, textBoxRef, handleLiveInput } = useFitText({
    text: el.text || '',
    width,
    height,
    safeBox,
    minFontSize: 7,
    maxFontSize: 42,
    onUpdate,
  })

  const offsetY = safeBox.offsetY ? `${Math.round(safeBox.offsetY * 100)}%` : '0%'

  return (
    <div
      style={{ color }}
      className="relative w-full h-full flex items-center justify-center select-none font-mono uppercase tracking-wider font-bold opacity-90"
    >
      {/* Hidden measuring element styled identically for binary-search text fit */}
      <div
        ref={measureRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: -9999,
          left: -9999,
          width: `${safeW}px`,
          visibility: 'hidden',
          pointerEvents: 'none',
          lineHeight: 1.15,
        }}
        className="whitespace-pre-line font-mono uppercase tracking-wider font-bold text-center break-words"
      >
        {el.text}
      </div>

      {/* Inline SVG stamp geometry */}
      <svg
        viewBox="0 0 200 200"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        <StampSvgFrame shape={shape} color={color} />
      </svg>

      {/* Safe inner text box */}
      <div
        ref={textBoxRef}
        onInput={handleLiveInput}
        style={{
          width: `${safeW}px`,
          maxHeight: `${safeH}px`,
          fontSize: '12px',
          lineHeight: 1.15,
          transform: `translateY(${offsetY})`,
        }}
        className="relative z-10 flex items-center justify-center text-center"
      >
        <EditableText
          value={el.text}
          editable={editable}
          onChange={(text) => onUpdate?.({ text })}
          className="w-full text-center font-mono uppercase tracking-wider font-bold break-words"
        />
      </div>
    </div>
  )
}
