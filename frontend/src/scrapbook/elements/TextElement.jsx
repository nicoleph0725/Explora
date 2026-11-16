import EditableText from './EditableText'

export default function TextElement({ el, editable, onUpdate }) {
  return (
    <EditableText
      value={el.text}
      editable={editable}
      onChange={(text) => onUpdate({ text })}
      style={{
        fontFamily: el.fontFamily || 'Caveat',
        fontSize: `${el.fontSize || 22}px`,
        color: el.color || '#4A1B21',
        fontWeight: el.fontWeight || 'normal',
        fontStyle: el.fontStyle || 'normal',
        textAlign: el.textAlign || 'left',
      }}
      className="p-1 leading-snug break-words w-full h-full"
    />
  )
}
