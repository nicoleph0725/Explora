import { useState, useEffect, useCallback, useRef } from 'react'

export const NARROW_BREAKPOINT = 900
export const TURN_DURATION_MS = 750

/**
 * Manages book spread / single-page navigation, responsive breakpoint,
 * reduced-motion preference, and 3D page-turn transition state.
 *
 * Spread layout (two-page mode):
 *   spread 0: [null (endpaper), pages[0]]
 *   spread 1: [pages[1], pages[2]]
 *   spread s: [pages[2*s - 1], pages[2*s]]
 */
export function usePageNavigation({ pageCount, disableKeys = false }) {
  const totalPages = Math.max(1, pageCount)

  const [isSinglePage, setIsSinglePage] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < NARROW_BREAKPOINT : false
  )
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  )

  // Track the left/primary page index (0-based) so resizing between single & spread keeps place
  const [currentPageIndex, setCurrentPageIndex] = useState(0)
  // { direction: 'next' | 'prev', fromSpread, toSpread, fromPage, toPage }
  const [turnState, setTurnState] = useState(null)
  const timerRef = useRef(null)

  useEffect(() => {
    const onResize = () => setIsSinglePage(window.innerWidth < NARROW_BREAKPOINT)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e) => setPrefersReducedMotion(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  // Clamp index if pageCount shrinks
  const clampedPageIndex = Math.min(currentPageIndex, totalPages - 1)

  // Convert current page index to spread index: page 0 -> spread 0; page 1,2 -> spread 1; page 3,4 -> spread 2
  const spreadCount = Math.floor(totalPages / 2) + 1
  const spreadIndex = clampedPageIndex === 0 ? 0 : Math.floor((clampedPageIndex + 1) / 2)

  const canPrev = isSinglePage ? clampedPageIndex > 0 : spreadIndex > 0
  const canNext = isSinglePage ? clampedPageIndex < totalPages - 1 : spreadIndex < spreadCount - 1

  const getSpreadIndices = useCallback(
    (sIdx) => {
      if (sIdx <= 0) return { leftIndex: null, rightIndex: 0 }
      const left = 2 * sIdx - 1
      const right = 2 * sIdx
      return {
        leftIndex: left < totalPages ? left : null,
        rightIndex: right < totalPages ? right : null,
      }
    },
    [totalPages]
  )

  const startNavigation = useCallback(
    (direction, nextIndex, nextSpread) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }

      if (prefersReducedMotion) {
        setTurnState(null)
        setCurrentPageIndex(nextIndex)
        return
      }

      setTurnState({
        direction,
        fromSpread: spreadIndex,
        toSpread: nextSpread,
        fromPage: clampedPageIndex,
        toPage: nextIndex,
      })

      timerRef.current = setTimeout(() => {
        setCurrentPageIndex(nextIndex)
        setTurnState(null)
        timerRef.current = null
      }, TURN_DURATION_MS)
    },
    [clampedPageIndex, prefersReducedMotion, spreadIndex]
  )

  const goNext = useCallback(() => {
    if (!canNext || turnState) return
    if (isSinglePage) {
      const nextIdx = clampedPageIndex + 1
      const nextSpread = nextIdx === 0 ? 0 : Math.floor((nextIdx + 1) / 2)
      startNavigation('next', nextIdx, nextSpread)
    } else {
      const nextSpread = spreadIndex + 1
      const nextIdx = 2 * nextSpread - 1
      startNavigation('next', nextIdx, nextSpread)
    }
  }, [canNext, turnState, isSinglePage, clampedPageIndex, spreadIndex, startNavigation])

  const goPrev = useCallback(() => {
    if (!canPrev || turnState) return
    if (isSinglePage) {
      const prevIdx = clampedPageIndex - 1
      const prevSpread = prevIdx === 0 ? 0 : Math.floor((prevIdx + 1) / 2)
      startNavigation('prev', prevIdx, prevSpread)
    } else {
      const prevSpread = spreadIndex - 1
      const prevIdx = prevSpread === 0 ? 0 : 2 * prevSpread - 1
      startNavigation('prev', prevIdx, prevSpread)
    }
  }, [canPrev, turnState, isSinglePage, clampedPageIndex, spreadIndex, startNavigation])

  useEffect(() => {
    if (disableKeys) return
    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        goNext()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        goPrev()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [disableKeys, goNext, goPrev])

  const { leftIndex, rightIndex } = getSpreadIndices(spreadIndex)

  let pageIndicator = `Page ${clampedPageIndex + 1} of ${totalPages}`
  if (!isSinglePage) {
    if (leftIndex !== null && rightIndex !== null) {
      pageIndicator = `Pages ${leftIndex + 1}-${rightIndex + 1} of ${totalPages}`
    } else if (leftIndex !== null) {
      pageIndicator = `Page ${leftIndex + 1} of ${totalPages}`
    } else if (rightIndex !== null) {
      pageIndicator = `Page ${rightIndex + 1} of ${totalPages}`
    }
  }

  return {
    isSinglePage,
    prefersReducedMotion,
    currentPageIndex: clampedPageIndex,
    spreadIndex,
    spreadCount,
    leftIndex,
    rightIndex,
    getSpreadIndices,
    canPrev,
    canNext,
    goNext,
    goPrev,
    turnState,
    pageIndicator,
  }
}
