import EditableText from './EditableText'

export default function TornPaperElement({ el, editable, onUpdate }) {
  const bg = el.bgColor || '#FDFBF7'
  const textColor = el.color || el.textColor || '#4A1B21'
  const text = el.text ?? 'Field notes:\nHidden alleyways & warm lanterns after rain.'

  return (
    <div
      style={{
        backgroundColor: bg,
        color: textColor,
        fontFamily: el.fontFamily || 'Caveat',
        backgroundImage: `
          linear-gradient(to right, transparent 26px, rgba(217, 107, 67, 0.55) 26px 27.5px, transparent 27.5px),
          repeating-linear-gradient(to bottom, transparent 0 23px, rgba(166, 139, 99, 0.28) 23px 24px)
        `,
        filter: 'drop-shadow(0 3px 6px rgba(42, 18, 21, 0.16))',
      }}
      className="torn-paper-edge w-full h-full pt-3 pb-5 pl-9 pr-3 flex flex-col select-none border-t border-x border-beige-dark/70"
    >
      <EditableText
        value={text}
        editable={editable}
        onChange={(val) => onUpdate?.({ text: val })}
        className="text-lg font-semibold leading-[24px] flex-1"
      />
    </div>
  )
}
