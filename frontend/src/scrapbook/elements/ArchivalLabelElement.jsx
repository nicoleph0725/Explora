import EditableText from './EditableText'
import { useFitText } from './useFitText'

export default function ArchivalLabelElement({ el, editable, onUpdate }) {
  const bg = el.bgColor || '#FAF6F0'
  const borderColor = el.borderColor || '#C5A880'
  const textColor = el.color || el.textColor || '#4A1B21'
  const header = el.header ?? 'ARCHIVE NO. 04'
  const text = el.text ?? 'KYOTO • AUTUMN 2026'
  const width = el.width || 170
  const height = el.height || 64

  const { safeW, safeH, measureRef, textBoxRef, handleLiveInput } = useFitText({
    text,
    width,
    height,
    safeBox: { w: 0.82, h: 0.48, lockAspect: false },
    minFontSize: 8,
    maxFontSize: 18,
    onUpdate,
  })

  return (
    <div
      style={{ backgroundColor: bg, color: textColor }}
      className="archival-label-notched p-1.5 shadow-md w-full h-full flex select-none"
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
          lineHeight: 1.15,
        }}
        className="whitespace-pre-line font-mono uppercase font-bold tracking-wider text-center"
      >
        {text}
      </div>

      <div
        style={{ borderColor }}
        className="border-2 border-double w-full h-full px-2 py-1 flex flex-col items-center justify-between text-center"
      >
        <EditableText
          value={header}
          editable={editable}
          onChange={(val) => onUpdate?.({ header: val })}
          style={{ color: borderColor }}
          className="font-mono text-[8px] font-bold tracking-widest uppercase leading-none w-full truncate"
        />

        <div
          ref={textBoxRef}
          onInput={handleLiveInput}
          style={{
            width: `${safeW}px`,
            maxHeight: `${safeH}px`,
            fontSize: '12px',
            lineHeight: 1.15,
          }}
          className="flex-1 flex items-center justify-center w-full"
        >
          <EditableText
            value={text}
            editable={editable}
            onChange={(val) => onUpdate?.({ text: val })}
            className="font-mono uppercase font-bold tracking-wider text-center w-full"
          />
        </div>
      </div>
    </div>
  )
}
