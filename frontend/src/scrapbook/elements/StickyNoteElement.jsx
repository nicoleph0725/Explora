import EditableText from './EditableText'

export default function StickyNoteElement({ el, editable, onUpdate }) {
  return (
    <div
      style={{
        backgroundColor: el.bgColor || '#FFFBEB',
        borderColor: el.borderColor || '#FDE68A',
        color: el.color || el.textColor || '#78350F',
        fontFamily: el.fontFamily || 'Caveat',
      }}
      className="relative p-3 rounded-xs shadow-md border leading-tight flex flex-col w-full h-full"
    >
      <div className="w-12 h-3.5 washi-tape washi-tape-serrated absolute -top-2 left-1/2 -translate-x-1/2 pointer-events-none" />
      <EditableText
        value={el.text}
        editable={editable}
        onChange={(text) => onUpdate?.({ text })}
        className="text-base font-semibold pt-1 flex-1"
      />
    </div>
  )
}
