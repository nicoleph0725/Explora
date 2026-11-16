import { StickerIcon } from '../../ui/icons'
import { BADGE_ICONS } from './badgeIcons'
import EditableText from './EditableText'

export default function BadgeElement({ el, editable, onUpdate }) {
  const accentColor = el.color || '#722F37'
  const IconComponent = el.icon ? BADGE_ICONS[el.icon] || StickerIcon : null

  return (
    <div
      style={{
        backgroundColor: el.bgColor || '#FAF6F0',
        borderColor: accentColor,
      }}
      className="px-3 py-1.5 rounded-full border-2 shadow-md flex items-center justify-center gap-2 select-none w-full h-full"
    >
      {IconComponent ? (
        <IconComponent size={18} weight="duotone" style={{ color: accentColor }} className="shrink-0" />
      ) : (
        el.emoji && <span className="text-lg leading-none shrink-0">{el.emoji}</span>
      )}
      <EditableText
        value={el.label}
        editable={editable}
        onChange={(label) => onUpdate?.({ label })}
        style={{ color: accentColor }}
        className="font-mono text-xs font-bold tracking-tight truncate"
      />
    </div>
  )
}
