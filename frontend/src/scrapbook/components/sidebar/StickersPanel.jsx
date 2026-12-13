import { BADGE_ICONS } from '../../elements/badgeIcons'
import ElementContent from '../../elements/ElementContent'
import { STICKER_TEMPLATES } from '../../scrapbookData'
import { randomTilt } from '../../utils/randomTilt'
import { StickerIcon } from '../../../ui/icons'
import SectionLabel from './SectionLabel'
import { templateToElement } from './templateToElement'

const byCategory = (category) => STICKER_TEMPLATES.filter((s) => s.category === category)
const STAMPS = byCategory('stamps')
const POSTAGE = byCategory('postage')
const HARDWARE = byCategory('hardware')
const BADGES = byCategory('badges')

// Preview box for each sidebar tile, sized to the sticker's shape
const postageSize = (item) =>
  item.type === 'postmark' ? { width: 116, height: 46 } : { width: 74, height: 92 }
const hardwareSize = (item) => ({
  width: item.type === 'film-strip' ? 116 : item.type === 'paper-clip' ? 28 : 76,
  height: item.type === 'map-pin' && item.showFlag ? 38 : 68,
})

const TILE =
  'p-2 bg-parchment rounded-lg transition-all flex flex-col items-center justify-center cursor-pointer shadow-2xs hover:scale-103'

function PreviewTile({ item, size, className, onAdd }) {
  return (
    <button type="button" onClick={() => onAdd(item)} className={`${TILE} ${className}`}>
      <div style={size} className="pointer-events-none flex items-center justify-center">
        <ElementContent el={item} editable={false} />
      </div>
      <span className="text-[9px] font-mono text-stone-600 mt-1 truncate w-full text-center">{item.name}</span>
    </button>
  )
}

export default function StickersPanel({ addElementToPage }) {
  const addSticker = (tpl) => addElementToPage(templateToElement(tpl))

  return (
    <div className="space-y-4">
      <SectionLabel>Vintage Passport Stamps (8 Shapes)</SectionLabel>
      <div className="grid grid-cols-2 gap-2">
        {STAMPS.map((stamp) => (
          <PreviewTile
            key={stamp.id}
            item={{ ...stamp, width: 80, height: 80 }}
            size={{ width: 80, height: 80 }}
            className="border border-dashed border-stone-400/60 hover:border-maroon"
            onAdd={() => addSticker(stamp)}
          />
        ))}
      </div>

      <SectionLabel className="pt-2">Postage & Cancellation Marks</SectionLabel>
      <div className="grid grid-cols-2 gap-2">
        {POSTAGE.map((item) => (
          <PreviewTile
            key={item.id}
            item={item}
            size={postageSize(item)}
            className="border border-beige-dark hover:border-maroon"
            onAdd={addSticker}
          />
        ))}
      </div>

      <SectionLabel className="pt-2">Compass, Pins, Clips & Film</SectionLabel>
      <div className="grid grid-cols-2 gap-2">
        {HARDWARE.map((item) => (
          <PreviewTile
            key={item.id}
            item={item}
            size={hardwareSize(item)}
            className="border border-beige-dark hover:border-terracotta"
            onAdd={addSticker}
          />
        ))}
      </div>

      <SectionLabel className="pt-2">Travel Badges</SectionLabel>
      <div className="grid grid-cols-2 gap-2">
        {BADGES.map((badge) => {
          const BadgeIcon = BADGE_ICONS[badge.icon] || StickerIcon
          return (
            <button
              key={badge.id}
              type="button"
              onClick={() => addElementToPage({ ...templateToElement(badge), rotation: randomTilt(5) })}
              className="p-2 bg-parchment rounded-lg border border-beige-dark hover:border-terracotta transition-all flex items-center gap-2 cursor-pointer shadow-2xs hover:scale-103"
            >
              <BadgeIcon size={18} weight="duotone" style={{ color: badge.color }} className="shrink-0" />
              <span className="text-[10px] font-mono font-bold text-stone-700 truncate">{badge.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
