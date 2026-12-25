// Specks around the photo's edge: position (%), size and drift (px), delay (s)
const SPECKS = [
  { x: 8, y: 0, size: 2.2, dx: -7, dy: -20, delay: 0.1 },
  { x: 34, y: 0, size: 1.4, dx: 5, dy: -26, delay: 0.5 },
  { x: 63, y: 0, size: 1.8, dx: -4, dy: -18, delay: 0.25 },
  { x: 91, y: 0, size: 1.3, dx: 8, dy: -24, delay: 0.7 },
  { x: 100, y: 22, size: 2, dx: 12, dy: -14, delay: 0.4 },
  { x: 100, y: 58, size: 1.4, dx: 10, dy: -20, delay: 0.85 },
  { x: 100, y: 88, size: 1.8, dx: 13, dy: -12, delay: 0.2 },
  { x: 0, y: 30, size: 1.5, dx: -11, dy: -18, delay: 0.6 },
  { x: 0, y: 66, size: 2, dx: -13, dy: -12, delay: 0.3 },
  { x: 0, y: 92, size: 1.3, dx: -9, dy: -20, delay: 0.75 },
]

/** A few specks of antique gold that drift off a photo as it lifts (see index.css). */
export default function GoldDust() {
  return (
    <div aria-hidden="true" className="journal-dust">
      {SPECKS.map(({ x, y, size, dx, dy, delay }) => (
        <i
          key={`${x}-${y}`}
          style={{
            left: `${x}%`,
            top: `${y}%`,
            '--size': `${size}px`,
            '--dx': `${dx}px`,
            '--dy': `${dy}px`,
            '--delay': `${delay}s`,
          }}
        />
      ))}
    </div>
  )
}
