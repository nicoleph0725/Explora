import { PlayIcon, VideoIcon } from '../../ui/icons'
import EditableText from './EditableText'
import MediaFrame from './MediaFrame'

/**
 * A video pinned to the page like a developed film still: the chosen poster
 * frame, sprocket-hole edges and a play mark. It never plays on the canvas;
 * the journal view opens it in the lightbox.
 */
export default function VideoElement({ el, editable, onUpdate, onOpenMedia }) {
  return (
    <div className="bg-stone-900 p-2 pb-3 shadow-xl rounded-xs w-full h-full flex flex-col gap-2">
      <MediaFrame
        onOpen={onOpenMedia}
        label={`Play video${el.caption ? `: ${el.caption}` : ''}`}
        className="relative block w-full flex-1 min-h-0 overflow-hidden bg-stone-800 film-sprockets"
      >
        {el.posterUrl ? (
          <img
            src={el.posterUrl}
            alt={el.caption || 'Video thumbnail'}
            decoding="async"
            className="w-full h-full object-cover select-none"
            draggable={false}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-stone-500">
            <VideoIcon size={32} weight="light" />
          </div>
        )}
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="w-11 h-11 rounded-full bg-parchment/90 text-maroon shadow-lg flex items-center justify-center transition-transform group-hover/media:scale-110">
            <PlayIcon size={18} className="ml-0.5" weight="fill" />
          </span>
        </span>
      </MediaFrame>

      <EditableText
        value={el.caption}
        editable={editable}
        onChange={(caption) => onUpdate({ caption })}
        placeholder="Add a title…"
        style={{ fontFamily: el.fontFamily || 'Caveat' }}
        className="text-center text-beige-medium text-base font-semibold leading-tight px-1 shrink-0"
      />
    </div>
  )
}
