import { memo } from 'react'
import AirmailCardElement from './AirmailCardElement'
import ArchivalLabelElement from './ArchivalLabelElement'
import BadgeElement from './BadgeElement'
import BoardingPassElement from './BoardingPassElement'
import CompassRoseElement from './CompassRoseElement'
import FilmStripElement from './FilmStripElement'
import LuggageTagElement from './LuggageTagElement'
import MapPinElement from './MapPinElement'
import PaperClipElement from './PaperClipElement'
import PolaroidElement from './PolaroidElement'
import PostageStampElement from './PostageStampElement'
import PostmarkElement from './PostmarkElement'
import StampElement from './StampElement'
import StickyNoteElement from './StickyNoteElement'
import TapeElement from './TapeElement'
import TextElement from './TextElement'
import TicketElement from './TicketElement'
import TornPaperElement from './TornPaperElement'
import VideoElement from './VideoElement'
import WaxSealElement from './WaxSealElement'

/**
 * Element renderers, keyed by `el.type`.
 * Add a new element type by creating a component and registering it here.
 *
 * Every renderer receives:
 *   el          the element data
 *   editable    true in the editor, false in the journal view
 *   onUpdate    (patch) => void, editor only
 *   onOpenMedia () => void, journal view only (photos/videos)
 */
export const ELEMENT_RENDERERS = {
  text: memo(TextElement),
  polaroid: memo(PolaroidElement),
  video: memo(VideoElement),
  stamp: memo(StampElement),
  badge: memo(BadgeElement),
  tape: memo(TapeElement),
  'sticky-note': memo(StickyNoteElement),
  ticket: memo(TicketElement),
  'wax-seal': memo(WaxSealElement),
  'postage-stamp': memo(PostageStampElement),
  'luggage-tag': memo(LuggageTagElement),
  'boarding-pass': memo(BoardingPassElement),
  postmark: memo(PostmarkElement),
  'airmail-card': memo(AirmailCardElement),
  'film-strip': memo(FilmStripElement),
  'compass-rose': memo(CompassRoseElement),
  'paper-clip': memo(PaperClipElement),
  'torn-paper': memo(TornPaperElement),
  'map-pin': memo(MapPinElement),
  'archival-label': memo(ArchivalLabelElement),
}

/** Element types that open in the journal view's lightbox */
export const MEDIA_ELEMENT_TYPES = new Set(['polaroid', 'video'])

