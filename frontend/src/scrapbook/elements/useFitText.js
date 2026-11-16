import { useRef, useLayoutEffect, useCallback } from 'react'

/**
 * Safe inner text box as fraction of total element dimensions per stamp shape.
 * `lockAspect: true` keeps width === height when growing for overflow.
 */
export const STAMP_SAFE_BOXES = {
  circle: { w: 0.7, h: 0.62, lockAspect: true },
  oval: { w: 0.72, h: 0.56, lockAspect: false },
  rect: { w: 0.86, h: 0.78, lockAspect: false },
  'double-ring': { w: 0.76, h: 0.44, lockAspect: true },
  hexagon: { w: 0.68, h: 0.58, lockAspect: false },
  diamond: { w: 0.56, h: 0.5, lockAspect: false },
  triangle: { w: 0.58, h: 0.44, lockAspect: false, offsetY: 0.12 },
  scalloped: { w: 0.68, h: 0.6, lockAspect: true },
}

function findBestFontSize(el, safeW, safeH, minFontSize, maxFontSize) {
  el.style.width = `${safeW}px`
  let lo = minFontSize
  let hi = maxFontSize
  let best = minFontSize

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2)
    el.style.fontSize = `${mid}px`
    if (el.scrollWidth <= safeW + 1 && el.scrollHeight <= safeH + 1) {
      best = mid
      lo = mid + 1
    } else {
      hi = mid - 1
    }
  }
  return best
}

/**
 * Binary-searches the largest font size (in [minFontSize, maxFontSize]) that fits
 * inside `safeW x safeH` using a hidden measuring element.
 * If text still overflows at `minFontSize`, invokes `onUpdate` to grow the element
 * height (and width for aspect-locked shapes or horizontal overflow) so text never clips.
 */
export function useFitText({
  text = '',
  width = 140,
  height = 140,
  safeBox = STAMP_SAFE_BOXES.circle,
  minFontSize = 7,
  maxFontSize = 42,
  onUpdate,
}) {
  const measureRef = useRef(null)
  const textBoxRef = useRef(null)

  const safeW = Math.max(24, Math.floor(width * (safeBox?.w ?? 0.75)))
  const safeH = Math.max(18, Math.floor(height * (safeBox?.h ?? 0.65)))
  const lockAspect = Boolean(safeBox?.lockAspect)
  const safeBoxW = safeBox?.w ?? 0.75
  const safeBoxH = safeBox?.h ?? 0.65

  const onUpdateRef = useRef(onUpdate)
  useLayoutEffect(() => {
    onUpdateRef.current = onUpdate
  })

  useLayoutEffect(() => {
    const el = measureRef.current
    if (!el) return

    el.textContent = text
    const best = findBestFontSize(el, safeW, safeH, minFontSize, maxFontSize)
    if (textBoxRef.current) {
      textBoxRef.current.style.fontSize = `${best}px`
    }

    const updateFn = onUpdateRef.current
    if (updateFn) {
      el.style.fontSize = `${minFontSize}px`
      const sW = el.scrollWidth
      const sH = el.scrollHeight
      if (sW > safeW + 1 || sH > safeH + 1) {
        const neededSafeW = Math.max(safeW, sW + 4)
        el.style.width = `${neededSafeW}px`
        const neededSafeH = Math.max(safeH, el.scrollHeight + 4)
        const reqW = Math.ceil(neededSafeW / safeBoxW)
        const reqH = Math.ceil(neededSafeH / safeBoxH)

        if (lockAspect) {
          const nextSize = Math.max(width, height, reqW, reqH)
          if (nextSize > width || nextSize > height) {
            updateFn({ width: nextSize, height: nextSize })
          }
        } else {
          const nextW = Math.max(width, reqW)
          const nextH = Math.max(height, reqH)
          if (nextW > width || nextH > height) {
            updateFn({
              ...(nextW > width ? { width: nextW } : {}),
              ...(nextH > height ? { height: nextH } : {}),
            })
          }
        }
      }
    }
  }, [text, width, height, safeW, safeH, minFontSize, maxFontSize, lockAspect, safeBoxW, safeBoxH])

  const handleLiveInput = useCallback(
    (e) => {
      const el = measureRef.current
      if (!el) return
      el.textContent = e.currentTarget.innerText
      const best = findBestFontSize(el, safeW, safeH, minFontSize, maxFontSize)
      if (textBoxRef.current) {
        textBoxRef.current.style.fontSize = `${best}px`
      }
    },
    [safeW, safeH, minFontSize, maxFontSize]
  )

  return {
    safeW,
    safeH,
    measureRef,
    textBoxRef,
    handleLiveInput,
  }
}
