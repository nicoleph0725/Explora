import { useCallback } from 'react'
import { createPage, newId, renumberPages } from '../pageFactory'

/**
 * Add, delete and duplicate pages. Reads the latest pages from refs so the
 * callbacks stay stable, and commits through `commitPages` (state + undo history).
 */
export function usePageActions({
  pagesRef,
  activePageIndexRef,
  commitPages,
  setActivePageIndex,
  setSelectedElementId,
  bottomScrollRef,
}) {
  const handleAddNewPage = useCallback(() => {
    const curPages = pagesRef.current
    const updated = [...curPages, createPage(curPages.length + 1)]
    commitPages(updated)
    setActivePageIndex(updated.length - 1)
    setSelectedElementId(null)

    // Scroll the filmstrip to the new page once it has rendered
    setTimeout(() => {
      if (bottomScrollRef.current) {
        bottomScrollRef.current.scrollLeft = bottomScrollRef.current.scrollWidth
      }
    }, 100)
  }, [pagesRef, commitPages, setActivePageIndex, setSelectedElementId, bottomScrollRef])

  const handleDeletePage = useCallback(
    (pageIdx, e) => {
      e?.stopPropagation()
      const curPages = pagesRef.current
      if (curPages.length <= 1) {
        alert('Your scrapbook must have at least one page!')
        return
      }

      const updated = renumberPages(curPages.filter((_, idx) => idx !== pageIdx))
      commitPages(updated)

      const curActiveIdx = activePageIndexRef.current
      if (curActiveIdx >= updated.length) {
        setActivePageIndex(updated.length - 1)
      } else if (curActiveIdx === pageIdx) {
        setActivePageIndex(Math.max(0, pageIdx - 1))
      }
      setSelectedElementId(null)
    },
    [pagesRef, activePageIndexRef, commitPages, setActivePageIndex, setSelectedElementId]
  )

  const handleDuplicatePage = useCallback(
    (pageIdx, e) => {
      e?.stopPropagation()
      const curPages = pagesRef.current
      const targetPage = curPages[pageIdx]
      const duplicatedPage = {
        ...targetPage,
        id: newId('page'),
        title: `${targetPage.title} (Copy)`,
        elements: targetPage.elements.map((el) => ({ ...el, id: newId('el') })),
      }

      commitPages(
        renumberPages([...curPages.slice(0, pageIdx + 1), duplicatedPage, ...curPages.slice(pageIdx + 1)])
      )
      setActivePageIndex(pageIdx + 1)
      setSelectedElementId(null)
    },
    [pagesRef, commitPages, setActivePageIndex, setSelectedElementId]
  )

  return { handleAddNewPage, handleDeletePage, handleDuplicatePage }
}
