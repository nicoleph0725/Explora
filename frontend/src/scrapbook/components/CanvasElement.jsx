import { memo, useCallback, useRef } from 'react'
import { CloseIcon } from '../../ui/icons'
import ElementContent from '../elements/ElementContent'
import { getElementBoxStyle } from '../elements/elementBox'

// Helper to compute directional cursor based on handle position and current element rotation
function getRotatedCursor(handle, rotation = 0) {
  const baseAngles = {
    n: 0,
    ne: 45,
    e: 90,
    se: 135,
    s: 180,
    sw: 225,
    w: 270,
    nw: 315,
  }
  const base = baseAngles[handle] ?? 0
  const total = (((base + rotation) % 360) + 360) % 360
  if ((total >= 337.5 || total < 22.5) || (total >= 157.5 && total < 202.5)) {
    return 'ns-resize'
  }
  if ((total >= 22.5 && total < 67.5) || (total >= 202.5 && total < 247.5)) {
    return 'nesw-resize'
  }
  if ((total >= 67.5 && total < 112.5) || (total >= 247.5 && total < 292.5)) {
    return 'ew-resize'
  }
  return 'nwse-resize'
}

const CORNER_HANDLES = [
  { id: 'nw', className: '-top-2 -left-2' },
  { id: 'ne', className: '-top-2 -right-2' },
  { id: 'se', className: '-bottom-2 -right-2' },
  { id: 'sw', className: '-bottom-2 -left-2' },
]

function CanvasElement({
  el,
  isSelected,
  isInteracting,
  interactionType,
  onStartMove,
  onStartResize,
  onStartRotate,
  onUpdateElement,
  onDeleteElement,
}) {
  const elementRef = useRef(null)
  const elId = el.id

  const rotation = el.rotation || 0
  const isMoving = isInteracting && interactionType === 'move'
  const isRotating = isInteracting && interactionType === 'rotate'
  const isTextElement = el.type === 'text'

  const handleUpdate = useCallback(
    (updates) => onUpdateElement?.(updates, elId),
    [onUpdateElement, elId]
  )

  const handleDelete = useCallback(
    (e) => {
      e.stopPropagation()
      onDeleteElement?.(elId)
    },
    [onDeleteElement, elId]
  )

  return (
    <div
      ref={elementRef}
      tabIndex={-1}
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => {
        e.stopPropagation()
        // Pressing on editable text (captions, titles, stamp text) selects the
        // element and places the cursor; dragging only starts elsewhere
        const onText = isTextElement || e.target.closest('[data-editable-text]')
        onStartMove?.(e, el, !onText)
      }}
      style={{
        ...getElementBoxStyle(el),
        cursor: isMoving ? 'grabbing' : isTextElement ? 'text' : 'grab',
        willChange: isInteracting ? 'transform, left, top, width, height' : undefined,
      }}
      className={`group select-none ${
        isSelected ? 'z-40' : ''
      }`}
    >
      {/* Selection Bounding Box Outline (Draggable Border Handle) */}
      {isSelected && (
        <div
          onMouseDown={(e) => {
            e.stopPropagation()
            onStartMove?.(e, el, true)
          }}
          className="absolute -inset-1.5 border-2 border-maroon/90 rounded-sm z-30 ring-1 ring-gold/40 shadow-xs cursor-move hover:border-gold transition-colors"
          title="Drag outline to move"
        />
      )}

      {/* ================= ROTATION HANDLE (TOP STEM & KNOB) ================= */}
      {isSelected && (
        <>
          {/* Connector stem */}
          <div
            className="absolute left-1/2 -top-6 w-[2px] h-6 bg-maroon/90 -translate-x-1/2 pointer-events-none z-30"
          />

          {/* Rotation knob */}
          <div
            onMouseDown={(e) => {
              e.stopPropagation()
              onStartRotate?.(e, el, elementRef.current)
            }}
            style={{ cursor: isRotating ? 'grabbing' : 'grab' }}
            className={`absolute left-1/2 -top-9 -translate-x-1/2 w-6 h-6 rounded-full bg-white border-2 border-maroon text-maroon shadow-md flex items-center justify-center hover:bg-maroon hover:text-gold hover:scale-115 transition-transform z-50 ${
              isRotating ? 'bg-maroon text-gold ring-2 ring-gold scale-115' : ''
            }`}
            title="Drag to rotate (Hold Shift to snap 15°)"
          >
            <svg
              className="w-3.5 h-3.5 fill-current pointer-events-none"
              viewBox="0 0 24 24"
            >
              <path d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46A7.93 7.93 0 0020 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74A7.93 7.93 0 004 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z" />
            </svg>
          </div>
        </>
      )}

      {/* ================= 4 CORNER RESIZE HANDLES (LOCKED RATIO) ================= */}
      {isSelected &&
        CORNER_HANDLES.map((h) => {
          const cursor = getRotatedCursor(h.id, rotation)
          return (
            <div
              key={h.id}
              onMouseDown={(e) => {
                e.stopPropagation()
                if (onStartResize) {
                  const domNode = e.currentTarget.parentElement
                  onStartResize(e, h.id, el, domNode)
                }
              }}
              style={{ cursor }}
              className={`absolute ${h.className} w-3.5 h-3.5 rounded-xs bg-white border-2 border-maroon shadow-xs hover:bg-gold hover:border-maroon-dark hover:scale-125 transition-transform z-40`}
              title="Drag corner to scale (keeps ratio)"
            />
          )
        })}

      {/* Quick Delete Button on Selected Element */}
      {isSelected && !isInteracting && (
        <button
          onMouseDown={(e) => {
            e.stopPropagation()
          }}
          onClick={handleDelete}
          className="absolute -top-2.5 -right-2.5 w-5 h-5 rounded-full bg-maroon text-white text-[10px] font-bold shadow-md hover:bg-red-600 hover:scale-110 transition-transform flex items-center justify-center cursor-pointer z-50 border border-white"
          title="Delete element"
        >
          <CloseIcon size={11} weight="bold" />
        </button>
      )}

      <ElementContent el={el} editable onUpdate={handleUpdate} />
    </div>
  )
}

export default memo(CanvasElement)

