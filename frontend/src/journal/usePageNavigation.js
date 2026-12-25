import { useState, useEffect, useCallback, useRef } from 'react'

// Must match the journal-turn-* animation length in index.css
export const TURN_DURATION_MS = 750
const SETTLE_MS = 150

// Spread 0 is [endpaper, page 0]; spread s >= 1 is [page 2s-1, page 2s]
const spreadOfPage = (pageIdx) => (pageIdx === 0 ? 0 : Math.floor((pageIdx + 1) / 2))
const firstPageOfSpread = (spreadIdx) => (spreadIdx === 0 ? 0 : 2 * spreadIdx - 1)

/**
 * Manages book spread navigation, reduced-motion preference, and 3D page-turn
 * transition state.
 *
 * Spread layout ("left" is the top page when the book is stacked on a phone):
 *   spread 0: [null (endpaper), pages[0]]
 *   spread 1: [pages[1], pages[2]]
 *   spread s: [pages[2*s - 1], pages[2*s]]
 */
export function usePageNavigation({ pageCount, disableKeys = false }) {
  const totalPages = Math.max(1, pageCount)

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  )

  // The first visible page of the open spread (0-based)
  const [currentPageIndex, setCurrentPageIndex] = useState(0)
  // { direction: 'next' | 'prev', fromSpread, toSpread, toPage, dragging, settled }
  const [turnState, setTurnState] = useState(null)
  const timerRef = useRef(null)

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

  const canPrev = spreadIndex > 0
  const canNext = spreadIndex < spreadCount - 1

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

  // The turned leaf now lies exactly over the page it landed on. Swap the pages underneath
  // first ("settled") and only remove the leaf a moment later, so photos underneath
  // have painted before the leaf disappears (no flash on Safari).
  const settle = useCallback((landedPage) => {
    if (landedPage !== null) setCurrentPageIndex(landedPage)
    setTurnState((s) => (s ? { ...s, settled: true } : s))
    timerRef.current = setTimeout(() => {
      setTurnState(null)
      timerRef.current = null
    }, SETTLE_MS)
  }, [])

  // Turn one spread forwards (+1) or backwards (-1). Returns true if a page started turning.
  const startTurn = useCallback(
    (step, dragging) => {
      if (turnState || !(step > 0 ? canNext : canPrev)) return false
      const toSpread = spreadIndex + step
      const toPage = firstPageOfSpread(toSpread)

      if (prefersReducedMotion) {
        setCurrentPageIndex(toPage)
        return false
      }

      setTurnState({
        direction: step > 0 ? 'next' : 'prev',
        fromSpread: spreadIndex,
        toSpread,
        toPage,
        dragging,
      })
      if (!dragging) timerRef.current = setTimeout(() => settle(toPage), TURN_DURATION_MS)
      return true
    },
    [canNext, canPrev, turnState, spreadIndex, prefersReducedMotion, settle]
  )
  const turn = useCallback((step) => startTurn(step, false), [startTurn])

  // Finger-driven turns: the swipe moves the page itself, then reports whether it was
  // turned all the way (commit) or let fall back
  const beginDrag = useCallback((step) => startTurn(step, true), [startTurn])
  const endDrag = useCallback(
    (commit) => settle(commit && turnState ? turnState.toPage : null),
    [settle, turnState]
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

  let pageIndicator = `Page ${(leftIndex ?? rightIndex) + 1} of ${totalPages}`
  if (leftIndex !== null && rightIndex !== null) {
    pageIndicator = `Pages ${leftIndex + 1}-${rightIndex + 1} of ${totalPages}`
  }

  return {
    currentPageIndex: clampedPageIndex,
    leftIndex,
    rightIndex,
    getSpreadIndices,
    canPrev,
    canNext,
    goNext,
    goPrev,
    beginDrag,
    endDrag,
    turnState,
    pageIndicator,
  }
}
