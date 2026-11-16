import { BADGE_ICONS } from '../../elements/badgeIcons'
import ElementContent from '../../elements/ElementContent'
import { STICKER_TEMPLATES } from '../../scrapbookData'
import { StickerIcon } from '../../../ui/icons'

function toNewStickerElement(tpl) {
  const next = { ...tpl }
  delete next.id
  delete next.category
  delete next.name
  return next
}

export default function StickersPanel({ addElementToPage }) {
  const stamps = STICKER_TEMPLATES.filter((s) => s.category === 'stamps')
  const postage = STICKER_TEMPLATES.filter((s) => s.category === 'postage')
  const hardware = STICKER_TEMPLATES.filter((s) => s.category === 'hardware')
  const badges = STICKER_TEMPLATES.filter((s) => s.category === 'badges')

  return (
    <div className="space-y-4">
      <div className="text-[11px] font-mono text-stone-500 uppercase tracking-wider">
        Vintage Passport Stamps (8 Shapes)
      </div>
      <div className="grid grid-cols-2 gap-2">
        {stamps.map((stamp) => (
          <button
            key={stamp.id}
            onClick={() => addElementToPage(toNewStickerElement(stamp))}
            className="p-2 bg-parchment rounded-lg border border-dashed border-stone-400/60 hover:border-maroon transition-all flex flex-col items-center justify-center text-center cursor-pointer shadow-2xs hover:scale-103"
          >
            <div className="w-20 h-20 pointer-events-none">
              <ElementContent el={{ ...stamp, width: 80, height: 80 }} editable={false} />
            </div>
            <span className="text-[9px] font-mono text-stone-600 mt-1 truncate w-full">{stamp.name}</span>
          </button>
        ))}
      </div>

      <div className="text-[11px] font-mono text-stone-500 uppercase tracking-wider pt-2">
        Postage & Cancellation Marks
      </div>
      <div className="grid grid-cols-2 gap-2">
        {postage.map((item) => (
          <button
            key={item.id}
            onClick={() => addElementToPage(toNewStickerElement(item))}
            className="p-2 bg-parchment rounded-lg border border-beige-dark hover:border-maroon transition-all flex flex-col items-center justify-center cursor-pointer shadow-2xs hover:scale-103"
          >
            <div
              style={{
                width: item.type === 'postmark' ? 116 : 74,
                height: item.type === 'postmark' ? 46 : 92,
              }}
              className="pointer-events-none flex items-center justify-center"
            >
              <ElementContent el={item} editable={false} />
            </div>
            <span className="text-[9px] font-mono text-stone-600 mt-1 truncate w-full text-center">
              {item.name}
            </span>
          </button>
        ))}
      </div>

      <div className="text-[11px] font-mono text-stone-500 uppercase tracking-wider pt-2">
        Compass, Pins, Clips & Film
      </div>
      <div className="grid grid-cols-2 gap-2">
        {hardware.map((item) => (
          <button
            key={item.id}
            onClick={() => addElementToPage(toNewStickerElement(item))}
            className="p-2 bg-parchment rounded-lg border border-beige-dark hover:border-terracotta transition-all flex flex-col items-center justify-center cursor-pointer shadow-2xs hover:scale-103"
          >
            <div
              style={{
                width: item.type === 'film-strip' ? 116 : item.type === 'paper-clip' ? 28 : 76,
                height: item.type === 'map-pin' && item.showFlag ? 38 : 68,
              }}
              className="pointer-events-none flex items-center justify-center"
            >
              <ElementContent el={item} editable={false} />
            </div>
            <span className="text-[9px] font-mono text-stone-600 mt-1 truncate w-full text-center">
              {item.name}
            </span>
          </button>
        ))}
      </div>

      <div className="text-[11px] font-mono text-stone-500 uppercase tracking-wider pt-2">
        Travel Badges
      </div>
      <div className="grid grid-cols-2 gap-2">
        {badges.map((badge) => {
          const IconComponent = BADGE_ICONS[badge.icon] || StickerIcon
          return (
            <button
              key={badge.id}
              onClick={() =>
                addElementToPage({
                  ...toNewStickerElement(badge),
                  rotation: Math.floor(Math.random() * 10) - 5,
                })
              }
              className="p-2 bg-parchment rounded-lg border border-beige-dark hover:border-terracotta transition-all flex items-center gap-2 cursor-pointer shadow-2xs hover:scale-103"
            >
              <IconComponent size={18} weight="duotone" style={{ color: badge.color }} className="shrink-0" />
              <span className="text-[10px] font-mono font-bold text-stone-700 truncate">{badge.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
