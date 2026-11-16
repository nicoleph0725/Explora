import EditableText from './EditableText'
import { useFitText } from './useFitText'

export default function WaxSealElement({ el, editable, onUpdate }) {
  const bg = el.bgColor || '#722F37'
  const border = el.borderColor || '#4A1B21'
  const textColor = el.textColor || '#C5A880'
  const width = el.width || 64
  const height = el.height || width
  const label = el.text || '✦ E ✦'

  const { safeW, safeH, measureRef, textBoxRef, handleLiveInput } = useFitText({
    text: label,
    width,
    height,
    safeBox: { w: 0.65, h: 0.55, lockAspect: true },
    minFontSize: 8,
    maxFontSize: 28,
    onUpdate,
  })

  return (
    <div
      style={{
        background: `radial-gradient(circle at 35% 30%, ${bg}, ${border} 90%)`,
        borderColor: border,
        color: textColor,
      }}
      className="relative rounded-full border-4 shadow-lg flex items-center justify-center font-serif font-bold select-none w-full h-full"
    >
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
          lineHeight: 1.1,
        }}
        className="whitespace-pre-line font-serif font-bold text-center"
      >
        {label}
      </div>

      {/* Inner embossed brass ring */}
      <div
        style={{ borderColor: textColor }}
        className="absolute inset-1.5 rounded-full border border-dashed opacity-70 pointer-events-none"
      />

      <div
        ref={textBoxRef}
        onInput={handleLiveInput}
        style={{
          width: `${safeW}px`,
          maxHeight: `${safeH}px`,
          fontSize: '12px',
          lineHeight: 1.1,
        }}
        className="relative z-10 flex items-center justify-center text-center"
      >
        <EditableText
          value={label}
          editable={editable}
          onChange={(text) => onUpdate?.({ text })}
          className="w-full text-center"
        />
      </div>
    </div>
  )
}
