import { useEffect, useState } from 'react'
import { PAGE_HEIGHT, PAGE_WIDTH } from '../scrapbook/elements/elementBox'

const NARROW_BREAKPOINT = 900
// Leather cover showing around the pages (matches .journal-hardcover padding)
export const COVER_X = 36
export const COVER_Y = 28

function fitScale(pagesAcross, pagesDown, margin) {
  const availW = Math.max(280, window.innerWidth - margin)
  const availH = Math.max(120, window.innerHeight - 170) // header + footer controls
  return Math.min(
    1,
    availW / (PAGE_WIDTH * pagesAcross + COVER_X + 12),
    availH / (PAGE_HEIGHT * pagesDown + COVER_Y + 16)
  )
}

/**
 * Picks how the open book is held. Wide screens always show the two pages side by side.
 * On narrow screens we use whichever arrangement makes the pages bigger: stacked (spine
 * running across the middle) on an upright phone, side by side once it's turned sideways.
 */
function computeLayout() {
  if (typeof window === 'undefined') return { isStacked: false, scale: 1 }
  const isNarrow = window.innerWidth < NARROW_BREAKPOINT
  const sideBySide = fitScale(2, 1, 48)
  const stacked = isNarrow ? fitScale(1, 2, 24) : 0
  const isStacked = stacked > sideBySide
  return { isStacked, scale: Number((isStacked ? stacked : sideBySide).toFixed(3)) }
}

export function useBookLayout() {
  const [layout, setLayout] = useState(computeLayout)

  useEffect(() => {
    const update = () =>
      setLayout((prev) => {
        const next = computeLayout()
        return next.isStacked === prev.isStacked && next.scale === prev.scale ? prev : next
      })
    window.addEventListener('resize', update, { passive: true })
    return () => window.removeEventListener('resize', update)
  }, [])

  return layout
}
