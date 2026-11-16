/** Absolute position, size, rotation and stacking of an element on the 760x520 page. */
export function getElementBoxStyle(el) {
  return {
    position: 'absolute',
    left: `${el.x}px`,
    top: `${el.y}px`,
    width: el.width ? `${el.width}px` : 'auto',
    height: el.height ? `${el.height}px` : 'auto',
    transform: `rotate(${el.rotation || 0}deg)`,
    transformOrigin: 'center center',
    zIndex: el.zIndex || 1,
  }
}

/** Fixed size of a journal page, shared by the editor canvas and the journal view */
export const PAGE_WIDTH = 760
export const PAGE_HEIGHT = 520
