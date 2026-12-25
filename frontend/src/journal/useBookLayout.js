import { useEffect, useState } from 'react'
import { PAGE_HEIGHT, PAGE_WIDTH } from '../scrapbook/elements/elementBox'

const NARROW_BREAKPOINT = 900
// Leather cover showing around the pages (matches .journal-hardcover padding)
export const COVER_X = 36
export const COVER_Y = 28

function fitScale(pagesAcross, pagesDown, margin, controlsHeight) {
  const availW = Math.max(280, window.innerWidth - margin)
  const availH = Math.max(120, window.innerHeight - controlsHeight)
  return Math.min(
    1,
    availW / (PAGE_WIDTH * pagesAcross + COVER_X + 12),
    availH / (PAGE_HEIGHT * pagesDown + COVER_Y + 16)
  )
}

/**
 * Picks how the open book is held. Computers with a wide window always show the two pages
 * side by side. Touch screens and narrow windows use whichever arrangement makes the pages
 * bigger: stacked (spine running across the middle) when upright, side by side when sideways.
 *
 * `isTouch` (phones and tablets) turns pages by swiping, without buttons.
 */
function computeLayout() {
  if (typeof window === 'undefined') return { isTouch: false, isStacked: false, scale: 1 }
  const isTouch = Boolean(window.matchMedia?.('(pointer: coarse)').matches)
  const canStack = isTouch || window.innerWidth < NARROW_BREAKPOINT
  const controlsHeight = isTouch ? 150 : 170 // header + footer
  const sideBySide = fitScale(2, 1, 48, controlsHeight)
  const stacked = canStack ? fitScale(1, 2, 24, controlsHeight) : 0
  const isStacked = stacked > sideBySide
  return { isTouch, isStacked, scale: Number((isStacked ? stacked : sideBySide).toFixed(3)) }
}

export function useBookLayout() {
  const [layout, setLayout] = useState(computeLayout)

  useEffect(() => {
    const update = () =>
      setLayout((prev) => {
        const next = computeLayout()
        return Object.keys(next).every((key) => next[key] === prev[key]) ? prev : next
      })
    window.addEventListener('resize', update, { passive: true })
    return () => window.removeEventListener('resize', update)
  }, [])

  return layout
}
