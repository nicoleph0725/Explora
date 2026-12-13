/**
 * Off-screen copy of an element's text, styled like the visible text, that
 * useFitText measures to find the largest font size that fits.
 */
export default function FitTextMeasure({ measureRef, width, lineHeight, className, children }) {
  return (
    <div
      ref={measureRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        top: -9999,
        left: -9999,
        width: `${width}px`,
        visibility: 'hidden',
        pointerEvents: 'none',
        lineHeight,
      }}
      className={`whitespace-pre-line ${className}`}
    >
      {children}
    </div>
  )
}
