/**
 * Text that is contentEditable in the editor and plain text in the journal view.
 * Commits on blur (one history entry per edit, not one per keystroke).
 *
 * In the editor, `placeholder` is shown while empty, and pressing on the text
 * edits it instead of dragging the element (see CanvasElement).
 */
export default function EditableText({ value, editable, onChange, placeholder, className = '', style }) {
  if (!editable) {
    return (
      <div className={`whitespace-pre-line ${className}`} style={style}>
        {value}
      </div>
    )
  }

  return (
    <div
      className={`editable-text whitespace-pre-line outline-none select-text cursor-text ${className}`}
      style={style}
      data-editable-text
      data-placeholder={placeholder}
      contentEditable
      suppressContentEditableWarning
      onBlur={(e) => {
        const text = e.currentTarget.innerText
        if (text !== value) onChange?.(text)
      }}
    >
      {value}
    </div>
  )
}
