import { useCallback } from 'react'
import { newId } from '../pageFactory'

const topZIndex = (elements = []) => elements.reduce((acc, el) => Math.max(acc, el.zIndex || 1), 1)

/**
 * Add, update, delete, duplicate and re-layer elements on the active page.
 * Actions default to the selected element; all edits go through `mapActivePage`.
 */
export function useElementActions({
  pagesRef,
  activePageIndexRef,
  selectedElementIdRef,
  mapActivePage,
  setSelectedElementId,
}) {
  const addElementToPage = useCallback(
    (newElData) => {
      const id = newId('el')
      mapActivePage((pg) => ({
        ...pg,
        elements: [
          ...pg.elements,
          {
            id,
            x: 180 + Math.floor(Math.random() * 80),
            y: 100 + Math.floor(Math.random() * 80),
            zIndex: topZIndex(pg.elements) + 1,
            rotation: 0,
            ...newElData,
          },
        ],
      }))
      setSelectedElementId(id)
    },
    [mapActivePage, setSelectedElementId]
  )

  const updateSelectedElement = useCallback(
    (updates, targetId = selectedElementIdRef.current) => {
      if (!targetId) return
      mapActivePage((pg) => ({
        ...pg,
        elements: pg.elements.map((el) => (el.id === targetId ? { ...el, ...updates } : el)),
      }))
    },
    [mapActivePage, selectedElementIdRef]
  )

  const deleteSelectedElement = useCallback(
    (targetId = selectedElementIdRef.current) => {
      if (!targetId) return
      mapActivePage((pg) => ({
        ...pg,
        elements: pg.elements.filter((el) => el.id !== targetId),
      }))
      if (selectedElementIdRef.current === targetId) {
        setSelectedElementId(null)
      }
    },
    [mapActivePage, selectedElementIdRef, setSelectedElementId]
  )

  const duplicateElement = useCallback(
    (targetId = selectedElementIdRef.current) => {
      if (!targetId) return
      const activePage = pagesRef.current[activePageIndexRef.current]
      const original = activePage?.elements.find((el) => el.id === targetId)
      if (!original) return

      const copy = {
        ...original,
        id: newId('el'),
        x: (original.x || 0) + 20,
        y: (original.y || 0) + 20,
        zIndex: topZIndex(activePage.elements) + 1,
      }
      mapActivePage((pg) => ({ ...pg, elements: [...pg.elements, copy] }))
      setSelectedElementId(copy.id)
    },
    [mapActivePage, pagesRef, activePageIndexRef, selectedElementIdRef, setSelectedElementId]
  )

  const changeLayer = useCallback(
    (direction) => {
      const targetId = selectedElementIdRef.current
      if (!targetId) return
      mapActivePage((pg) => ({
        ...pg,
        elements: pg.elements.map((el) => {
          if (el.id !== targetId) return el
          const z = el.zIndex || 1
          return { ...el, zIndex: direction === 'up' ? z + 2 : Math.max(1, z - 2) }
        }),
      }))
    },
    [mapActivePage, selectedElementIdRef]
  )

  return { addElementToPage, updateSelectedElement, deleteSelectedElement, duplicateElement, changeLayer }
}
