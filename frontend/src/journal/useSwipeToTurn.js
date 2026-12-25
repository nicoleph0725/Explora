import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { TURN_DURATION_MS } from './usePageNavigation'

const START_DISTANCE = 10 // px the finger moves before it counts as a swipe, not a tap
const FLICK_SPEED = 0.35 // px per ms
// Any swipe this short and quick also counts as a flick. Slow phones deliver moves late and
// in bunches, so the speed between the last two can't be trusted on its own.
const QUICK_SWIPE = { maxTime: 500, minDistance: 24 }
const COMMIT_PROGRESS = 0.3 // let go past this point and the page finishes turning

const isZoomedIn = () => (window.visualViewport?.scale ?? 1) > 1.05

/**
 * Lets a finger pick up a page and turn it: the page follows the finger, then either
 * finishes turning or falls back when released. Swipe left (or up, when the pages are
 * stacked) for the next page; right (or down) for the previous one.
 *
 * The turn itself is the normal CSS page-turn animation. While dragging it is paused and
 * we move its clock by hand, so the page, its faces and the shadows all stay in step.
 */
export function useSwipeToTurn({ bookRef, isStacked, turnState, beginDrag, endDrag }) {
  const gesture = useRef(null)
  const progress = useRef(0)
  const animations = useRef([])
  const frame = useRef(null)

  const applyProgress = useCallback((value) => {
    progress.current = value
    for (const animation of animations.current) animation.currentTime = value * TURN_DURATION_MS
  }, [])

  // The turning page only exists once React has rendered it: collect its animations then
  const isDragging = Boolean(turnState?.dragging)
  useLayoutEffect(() => {
    if (!isDragging) return
    animations.current = (bookRef.current?.getAnimations?.({ subtree: true }) ?? []).filter((a) =>
      a.animationName?.startsWith('journal-')
    )
    applyProgress(progress.current)
    return () => {
      animations.current = []
    }
  }, [isDragging, bookRef, applyProgress])

  // While pinch-zoomed in, one finger should pan around the page instead of turning it
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const update = () => {
      if (bookRef.current) bookRef.current.style.touchAction = isZoomedIn() ? 'auto' : ''
    }
    update()
    viewport.addEventListener('resize', update)
    return () => viewport.removeEventListener('resize', update)
  }, [bookRef])

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const release = useCallback(
    (commit) => {
      const from = progress.current
      const target = commit ? 1 : 0
      const duration = 180 + 320 * Math.abs(target - from)
      const startedAt = performance.now()
      const step = (now) => {
        const t = Math.min(1, Math.max(0, (now - startedAt) / duration))
        applyProgress(from + (target - from) * (1 - (1 - t) ** 3))
        if (t < 1) frame.current = requestAnimationFrame(step)
        else endDrag(commit)
      }
      frame.current = requestAnimationFrame(step)
    },
    [applyProgress, endDrag]
  )

  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' || !e.isPrimary || turnState || isZoomedIn()) return
    gesture.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      time: e.timeStamp,
      active: false,
    }
  }

  const onPointerMove = (e) => {
    const g = gesture.current
    if (!g || g.id !== e.pointerId) return

    if (!g.active) {
      const dx = e.clientX - g.x
      const dy = e.clientY - g.y
      if (Math.max(Math.abs(dx), Math.abs(dy)) < START_DISTANCE) return
      const horizontal = Math.abs(dx) > Math.abs(dy)
      const direction = (horizontal ? dx : dy) < 0 ? 1 : -1
      progress.current = 0
      if ((!horizontal && !isStacked) || !beginDrag(direction)) {
        gesture.current = null
        return
      }
      // Keep receiving moves even though the touched photo is re-rendered mid-swipe
      e.currentTarget.setPointerCapture(e.pointerId)
      const box = e.currentTarget.getBoundingClientRect()
      const start = horizontal ? e.clientX : e.clientY
      Object.assign(g, {
        active: true,
        horizontal,
        direction,
        start,
        last: start,
        lastTime: e.timeStamp,
        speed: 0,
        distance: (horizontal ? box.width : box.height) * 0.75,
      })
      return
    }

    const position = g.horizontal ? e.clientX : e.clientY
    const elapsed = e.timeStamp - g.lastTime
    if (elapsed > 0) {
      g.speed = ((g.last - position) * g.direction) / elapsed
      g.last = position
      g.lastTime = e.timeStamp
    }
    applyProgress(Math.min(1, Math.max(0, ((g.start - position) * g.direction) / g.distance)))
  }

  const finish = (e, cancelled) => {
    const g = gesture.current
    if (!g || g.id !== e.pointerId) return
    gesture.current = null
    if (!g.active) return
    const speed = e.timeStamp - g.lastTime < 80 ? g.speed : 0
    const travelled = ((g.horizontal ? g.x : g.y) - g.last) * g.direction
    const isQuickSwipe =
      e.timeStamp - g.time < QUICK_SWIPE.maxTime && travelled > QUICK_SWIPE.minDistance
    const flungBack = speed < -FLICK_SPEED
    release(
      !cancelled &&
        !flungBack &&
        (speed > FLICK_SPEED || isQuickSwipe || progress.current > COMMIT_PROGRESS)
    )
  }

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: (e) => finish(e, false),
    onPointerCancel: (e) => finish(e, true),
  }
}
