import { useEffect } from 'react'

/**
 * Registers global keyboard shortcuts for the scrapbook editor:
 * - Ctrl+Z: Undo
 * - Ctrl+Y or Ctrl+Shift+Z: Redo
 * - Delete / Backspace: Delete selected element
 * - Escape: Deselect current element
 * - Arrow keys: Nudge selected element (Shift = 10px, Normal = 1px)
 * - Ctrl+D / Cmd+D: Duplicate selected element
 */

// Arrow key -> [axis, direction] for nudging the selected element
const NUDGE = { ArrowLeft: ['x', -1], ArrowRight: ['x', 1], ArrowUp: ['y', -1], ArrowDown: ['y', 1] }

export function useKeyboardShortcuts({
  selectedElementId,
  selectedElement,
  deleteSelectedElement,
  updateSelectedElement,
  duplicateElement,
  handleUndo,
  handleRedo,
  setSelectedElementId,
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      // While typing (inputs, or any editable text: text boxes, captions, titles,
      // sticker/stamp text) keys edit the text. Escape just leaves the text.
      const activeEl = document.activeElement
      const isTyping = activeEl?.tagName === 'INPUT' || activeEl?.tagName === 'TEXTAREA' || activeEl?.isContentEditable
      if (isTyping) {
        if (e.key === 'Escape') activeEl.blur()
        return
      }

      // Global Undo / Redo Shortcuts
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) {
          handleRedo()
        } else {
          handleUndo()
        }
        return
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        handleRedo()
        return
      }

      if (!selectedElementId) return

      const nudge = NUDGE[e.key]
      if (nudge) {
        e.preventDefault()
        const step = e.shiftKey ? 10 : 1
        const [axis, dir] = nudge
        updateSelectedElement({ [axis]: (selectedElement?.[axis] || 0) + dir * step })
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        deleteSelectedElement(selectedElementId)
      } else if (e.key === 'Escape') {
        setSelectedElementId(null)
      } else if (e.key === 'd' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        duplicateElement(selectedElementId)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    selectedElementId,
    selectedElement,
    deleteSelectedElement,
    updateSelectedElement,
    duplicateElement,
    handleUndo,
    handleRedo,
    setSelectedElementId,
  ])
}
