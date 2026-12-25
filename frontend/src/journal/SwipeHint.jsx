const FLIGHT_PATH = 'M172 424C172 360 228 345 214 285C203 238 160 215 176 120'

/**
 * Teaches the page-turn swipe: a paper plane takes off from a glowing touch point and
 * leaves a dotted route up the book, like on a map (animated in index.css).
 */
export default function SwipeHint() {
  return (
    <svg aria-hidden="true" className="journal-flight" viewBox="0 0 344 471">
      {/* Uncovers the dotted route as the plane passes */}
      <mask id="journal-flight-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="344" height="471">
        <path className="journal-flight-reveal" pathLength="1" d={FLIGHT_PATH} />
      </mask>
      <circle className="journal-flight-touch" cx="172" cy="424" r="20" />
      <g className="journal-flight-route" mask="url(#journal-flight-mask)">
        <path stroke="#FDFBF7" strokeWidth="6" d={FLIGHT_PATH} />
        <path stroke="#9C4D58" strokeWidth="3" d={FLIGHT_PATH} />
      </g>
      <g className="journal-flight-plane">
        <path fill="#FDFBF7" d="M0-25L-20 17L-4 10ZM0-25L20 17L4 10Z" />
        <path fill="#C5A880" d="M0-25L-4 10L0 20Z" />
        <path fill="#722F37" d="M0-25L4 10L0 20Z" />
      </g>
    </svg>
  )
}
