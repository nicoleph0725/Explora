import EditableText from './EditableText'

export default function TicketElement({ el, editable, onUpdate }) {
  const accent = el.color || el.textColor || '#4A1B21'
  return (
    <div
      style={{
        backgroundColor: el.bgColor || '#FAF6F0',
        borderColor: el.borderColor || '#E6D8C9',
        color: accent,
      }}
      className="boarding-pass-notches px-4 py-3 rounded border-2 border-dashed shadow-md font-mono text-[11px] leading-tight flex items-center justify-between gap-2 w-full h-full"
    >
      <EditableText
        value={el.text}
        editable={editable}
        onChange={(text) => onUpdate?.({ text })}
        className="font-bold flex-1"
      />
      <div
        style={{ borderColor: el.borderColor || '#D7C4B1' }}
        className="pl-2 border-l border-dashed text-[8px] tracking-widest uppercase opacity-70 select-none shrink-0"
      >
        ADMIT
        <br />
        ONE
      </div>
    </div>
  )
}
