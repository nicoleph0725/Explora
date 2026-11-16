import EditableText from './EditableText'
import MediaFrame from './MediaFrame'

export default function PolaroidElement({ el, editable, onUpdate, onOpenMedia }) {
  return (
    <div className="polaroid-card bg-white p-2.5 pb-4 shadow-xl border border-stone-200 w-full h-full flex flex-col justify-between">
      <div className="w-16 h-4 washi-tape absolute -top-2 left-1/2 -translate-x-1/2 rotate-[-2deg] z-10 pointer-events-none" />

      <MediaFrame
        onOpen={onOpenMedia}
        label={`Open photo${el.caption ? `: ${el.caption}` : ''}`}
        className="relative block w-full aspect-4/3 rounded-xs overflow-hidden bg-stone-100 mb-2 flex-1"
      >
        <img
          src={el.imageUrl}
          alt={el.caption || 'Polaroid photo'}
          decoding="async"
          className="w-full h-full object-cover select-none"
          draggable={false}
        />
      </MediaFrame>

      <EditableText
        value={el.caption}
        editable={editable}
        onChange={(caption) => onUpdate({ caption })}
        placeholder="Add a caption…"
        style={{ fontFamily: el.fontFamily || 'Caveat' }}
        className="text-center text-stone-800 text-base font-semibold leading-tight px-1 shrink-0"
      />
    </div>
  )
}
