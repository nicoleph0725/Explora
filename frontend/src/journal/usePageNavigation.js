import { useState, useEffect, useCallback, useRef } from 'react'

const NARROW_BREAKPOINT = 900
const TURN_DURATION_MS = 750
const SETTLE_MS = 150

// Spread 0 is [endpaper, page 0]; spread s >= 1 is [page 2s-1, page 2s]
const spreadOfPage = (pageIdx) => (pageIdx === 0 ? 0 : Math.floor((pageIdx + 1) / 2))
const firstPageOfSpread = (spreadIdx) => (spreadIdx === 0 ? 0 : 2 * spreadIdx - 1)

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

  const spreadCount = Math.floor(totalPages / 2) + 1
  const spreadIndex = spreadOfPage(clampedPageIndex)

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
        // The turned leaf now lies exactly over the new page. Swap the pages underneath
        // first ("settled") and only remove the leaf a moment later, so photos underneath
        // have painted before the leaf disappears (no flash on Safari).
        setCurrentPageIndex(nextIndex)
        setTurnState((s) => (s ? { ...s, settled: true } : s))
        timerRef.current = setTimeout(() => {
          setTurnState(null)
          timerRef.current = null
        }, SETTLE_MS)
      }, TURN_DURATION_MS)
    },
    [clampedPageIndex, prefersReducedMotion, spreadIndex]
  )

  // Turn one page (single-page mode) or one spread, forwards (+1) or backwards (-1)
  const turn = useCallback(
    (step) => {
      if (turnState || !(step > 0 ? canNext : canPrev)) return
      const direction = step > 0 ? 'next' : 'prev'
      if (isSinglePage) {
        const nextIdx = clampedPageIndex + step
        startNavigation(direction, nextIdx, spreadOfPage(nextIdx))
      } else {
        const nextSpread = spreadIndex + step
        startNavigation(direction, firstPageOfSpread(nextSpread), nextSpread)
      }
    },
    [canNext, canPrev, turnState, isSinglePage, clampedPageIndex, spreadIndex, startNavigation]
  )
  const goNext = useCallback(() => turn(1), [turn])
  const goPrev = useCallback(() => turn(-1), [turn])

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
