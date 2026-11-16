import { memo } from 'react'
import { ELEMENT_RENDERERS } from './elementRegistry'

/** Renders an element's visual content via the registry (no positioning or selection chrome). */
function ElementContent({ el, editable = false, onUpdate, onOpenMedia }) {
  const Renderer = ELEMENT_RENDERERS[el.type]
  if (!Renderer) return null
  return <Renderer el={el} editable={editable} onUpdate={onUpdate} onOpenMedia={onOpenMedia} />
}

export default memo(ElementContent)

