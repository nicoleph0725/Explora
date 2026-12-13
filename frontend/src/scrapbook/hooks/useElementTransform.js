import { useState, useRef, useEffect, useCallback } from 'react'
import {
  calculateResizeInit,
  calculateResizeStep,
  calculateRotateStep,
  calculateMoveStep,
} from '../utils/canvasTransformMath'

/**
 * Coordinates mouse interaction for moving, rotating, and resizing canvas elements.
 */
export function useElementTransform({
  pagesRef,
  setPages,
  activePageIndex,
  setSelectedElementId,
  zoomLevel,
  pushHistory,
  pagesBeforeTransformRef,
  canvasRef,
}) {
  const [transformState, setTransformState] = useState(null)
  const animFrameRef = useRef(null)

  // Live update of one element on the active page. Not added to undo history:
  // a whole drag becomes one history entry on mouse up.
  const patchElement = useCallback(
    (elId, patch) => {
      const updated = pagesRef.current.map((pg, pIdx) => {
        if (pIdx !== activePageIndex) return pg
        return { ...pg, elements: pg.elements.map((item) => (item.id === elId ? { ...item, ...patch } : item)) }
      })
      pagesRef.current = updated
      setPages(updated)
    },
    [activePageIndex, pagesRef, setPages]
  )

  // Bring the pressed element to the top layer (no-op if it is already the only one on top)
  const bringElementToTop = useCallback(
    (elId) => {
      const curPages = pagesRef.current
      const elements = (curPages[activePageIndex] || curPages[0])?.elements || []
      const target = elements.find((item) => item.id === elId)
      if (!target) return

      const zs = elements.map((item) => item.zIndex || 1)
      const maxZ = Math.max(1, ...zs)
      const countAtMax = zs.filter((z) => z === maxZ).length
      if ((target.zIndex || 1) === maxZ && countAtMax === 1) return

      patchElement(elId, { zIndex: maxZ + 1 })
    },
    [activePageIndex, pagesRef, patchElement]
  )

  // 1. Start Drag Move
  const handleStartMove = useCallback(
    (e, el, shouldDrag = true) => {
      if (el.type !== 'text' && document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur()
      }
      bringElementToTop(el.id)
      setSelectedElementId(el.id)

      if (shouldDrag) {
        pagesBeforeTransformRef.current = pagesRef.current
        setTransformState({
          type: 'move',
          id: el.id,
          startX: e.clientX,
          startY: e.clientY,
          origX: el.x || 0,
          origY: el.y || 0,
        })
      }
    },
    [bringElementToTop, pagesBeforeTransformRef, pagesRef, setSelectedElementId]
  )

  // 2. Start Rotate
  const handleStartRotate = useCallback(
    (e, el, targetEl) => {
      e.stopPropagation()
      const domEl = targetEl?.current || targetEl
      if (!domEl) return

      pagesBeforeTransformRef.current = pagesRef.current
      bringElementToTop(el.id)

      const rect = domEl.getBoundingClientRect()
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2
      const startAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX) * (180 / Math.PI)

      setSelectedElementId(el.id)
      setTransformState({
        type: 'rotate',
        id: el.id,
        centerX,
        centerY,
        startAngle,
        origRotation: el.rotation || 0,
      })
    },
    [bringElementToTop, pagesBeforeTransformRef, pagesRef, setSelectedElementId]
  )

  // 3. Start Resize
  const handleStartResize = useCallback(
    (e, handle, el, targetEl) => {
      e.stopPropagation()
      const domEl = targetEl?.current || targetEl
      if (!domEl) return

      pagesBeforeTransformRef.current = pagesRef.current
      bringElementToTop(el.id)

      const resizeData = calculateResizeInit({
        el,
        handle,
        domEl,
      })

      setSelectedElementId(el.id)
      setTransformState({
        type: 'resize',
        id: el.id,
        handle,
        ...resizeData,
      })
    },
    [bringElementToTop, pagesBeforeTransformRef, pagesRef, setSelectedElementId]
  )

  // Mouse Move & Up Listeners
  useEffect(() => {
    if (!transformState) return

    const handleMouseMove = (e) => {
      if (!transformState || !canvasRef.current) return

      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current)
      }

      const clientX = e.clientX
      const clientY = e.clientY
      const shiftKey = e.shiftKey

      animFrameRef.current = requestAnimationFrame(() => {
        const scale = zoomLevel / 100
        const { id, type } = transformState

        if (type === 'move') {
          const { newX, newY } = calculateMoveStep({ clientX, clientY, scale, transformState })
          patchElement(id, { x: newX, y: newY })
        } else if (type === 'rotate') {
          patchElement(id, { rotation: calculateRotateStep({ clientX, clientY, shiftKey, transformState }) })
        } else if (type === 'resize' && canvasRef.current) {
          const canvasRect = canvasRef.current.getBoundingClientRect()
          const { newX, newY, newW, newH } = calculateResizeStep({ clientX, clientY, canvasRect, scale, transformState })
          patchElement(id, { x: newX, y: newY, width: newW, height: newH })
        }
      })
    }

    const handleMouseUp = () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current)
      }
      setTransformState(null)

      // Push final state to history if modified
      if (pagesBeforeTransformRef.current) {
        if (pagesBeforeTransformRef.current !== pagesRef.current) {
          pushHistory(pagesRef.current)
        }
        pagesBeforeTransformRef.current = null
      }
    }

    window.addEventListener('mousemove', handleMouseMove, { passive: true })
    window.addEventListener('mouseup', handleMouseUp)

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current)
      }
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [transformState, zoomLevel, canvasRef, pagesRef, patchElement, pushHistory, pagesBeforeTransformRef])

  return {
    transformState,
    handleStartMove,
    handleStartRotate,
    handleStartResize,
  }
}

