import { CoverIcon, ThumbnailIcon } from '../../ui/icons'
import { getCoverImageUrl } from '../../media/mediaElements'

const buttonClass =
  'h-8 px-2.5 rounded-md bg-parchment hover:bg-beige-medium border border-beige-dark text-xs font-semibold text-maroon flex items-center gap-1.5 cursor-pointer shadow-2xs'

/** Toolbar actions for a selected photo or video: set journal cover, choose video thumbnail. */
export default function MediaActions({ element, onSetCover, onChooseThumbnail }) {
  const canChooseThumbnail = element.type === 'video' && element.mediaId
  const canSetCover = Boolean(getCoverImageUrl(element))
  if (!canChooseThumbnail && !canSetCover) return null

  return (
    <>
      {canChooseThumbnail && (
        <button onClick={() => onChooseThumbnail(element)} className={buttonClass} title="Choose the frame shown for this video">
          <ThumbnailIcon size={14} />
          <span className="hidden sm:inline">Thumbnail</span>
        </button>
      )}
      {canSetCover && (
        <button onClick={() => onSetCover(element)} className={buttonClass} title="Use this as the journal's cover image">
          <CoverIcon size={14} />
          <span className="hidden sm:inline">Set as cover</span>
        </button>
      )}
    </>
  )
}
