import { useState, useRef, useEffect, useCallback } from 'react'
import { getErrorMessage, setCachedJournal, updateJournal } from '../api'
import { elementFromAsset, getCoverImageUrl } from '../media/mediaElements'
import { fileNameWithoutExtension } from '../media/mediaFiles'
import { useMediaUpload } from '../media/useMediaUpload'
import VideoThumbnailPicker from '../media/VideoThumbnailPicker'
import TopEditingToolbar from './components/TopEditingToolbar'
import AssetSidebar from './components/AssetSidebar'
import ScrapbookCanvas from './components/ScrapbookCanvas'
import BottomFilmstrip from './components/BottomFilmstrip'

// Custom Hooks & Utilities
import { useScrapbookHistory } from './hooks/useScrapbookHistory'
import { useScrapbookAutosave } from './hooks/useScrapbookAutosave'
import { useElementTransform } from './hooks/useElementTransform'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { getPatternBg } from './utils/canvasPatterns'
import { createPage, createWelcomePage } from './pageFactory'

/**
 * The scrapbook editor for one loaded journal (see ScrapbookEditor for loading).
 */
export default function EditorWorkspace({ journal, onBack, onView }) {
  const [journalId, setJournalId] = useState(journal?.id || null)
  const [pages, setPages] = useState(() =>
    journal?.pages?.length ? structuredClone(journal.pages) : [createWelcomePage(journal?.title)]
  )

  const [activePageIndex, setActivePageIndex] = useState(0)
  const [selectedElementId, setSelectedElementId] = useState(null)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [activeSidebarTab, setActiveSidebarTab] = useState('photos')
  const [scrapbookTitle, setScrapbookTitle] = useState(journal?.title || 'My Scrapbook')
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [zoomLevel, setZoomLevel] = useState(100)

  const canvasRef = useRef(null)
  const bottomScrollRef = useRef(null)

  // Keep fresh references synchronized outside render for stable callbacks
  const pagesRef = useRef(pages)
  const titleRef = useRef(scrapbookTitle)
  const journalIdRef = useRef(journalId)
  const activePageIndexRef = useRef(activePageIndex)
  const selectedElementIdRef = useRef(selectedElementId)
  useEffect(() => {
    pagesRef.current = pages
    titleRef.current = scrapbookTitle
    journalIdRef.current = journalId
    activePageIndexRef.current = activePageIndex
    selectedElementIdRef.current = selectedElementId
  }, [pages, scrapbookTitle, journalId, activePageIndex, selectedElementId])

  // Ensure the in-memory journal cache always reflects the latest edits on exit
  useEffect(() => {
    return () => {
      if (journalIdRef.current) {
        setCachedJournal(journalIdRef.current, {
          title: titleRef.current,
          pages: pagesRef.current,
        })
      }
    }
  }, [])

  const activePage = pages[activePageIndex] || pages[0]
  const selectedElement = activePage?.elements.find((el) => el.id === selectedElementId)

  // 1. History & Undo/Redo Hook
  const {
    canUndo,
    canRedo,
    pushHistory,
    handleUndo,
    handleRedo,
    pagesBeforeTransformRef,
  } = useScrapbookHistory({
    initialPages: pages,
    pagesRef,
    setPages,
    setSelectedElementId,
  })

  // 2. Debounced Autosave Hook (LocalStorage + Backend DB)
  const { saveStatus } = useScrapbookAutosave({
    pages,
    scrapbookTitle,
    journalId,
    setJournalId,
    scrapbook: journal,
  })

  // 3. Canvas Element Transform Hook (Drag, Rotate, Corner Resize)
  const {
    transformState,
    handleStartMove,
    handleStartRotate,
    handleStartResize,
  } = useElementTransform({
    pagesRef,
    setPages,
    activePageIndex,
    setSelectedElementId,
    zoomLevel,
    pushHistory,
    pagesBeforeTransformRef,
    canvasRef,
  })

  // ================= PAGE ACTIONS =================
  const handleAddNewPage = useCallback(() => {
    const curPages = pagesRef.current
    const newPageNum = curPages.length + 1
    const newPage = createPage(newPageNum)

    const updatedPages = [...curPages, newPage]
    pagesRef.current = updatedPages
    setPages(updatedPages)
    pushHistory(updatedPages)
    setActivePageIndex(updatedPages.length - 1)
    setSelectedElementId(null)

    setTimeout(() => {
      if (bottomScrollRef.current) {
        bottomScrollRef.current.scrollLeft = bottomScrollRef.current.scrollWidth
      }
    }, 100)
  }, [pushHistory])

  const handleDeletePage = useCallback(
    (pageIdx, e) => {
      e?.stopPropagation()
      const curPages = pagesRef.current
      if (curPages.length <= 1) {
        alert('Your scrapbook must have at least one page!')
        return
      }

      const updated = curPages
        .filter((_, idx) => idx !== pageIdx)
        .map((p, idx) => ({ ...p, pageNumber: idx + 1 }))

      pagesRef.current = updated
      setPages(updated)
      pushHistory(updated)
      const curActiveIdx = activePageIndexRef.current
      if (curActiveIdx >= updated.length) {
        setActivePageIndex(updated.length - 1)
      } else if (curActiveIdx === pageIdx) {
        setActivePageIndex(Math.max(0, pageIdx - 1))
      }
      setSelectedElementId(null)
    },
    [pushHistory]
  )

  const handleDuplicatePage = useCallback(
    (pageIdx, e) => {
      e?.stopPropagation()
      const curPages = pagesRef.current
      const targetPage = curPages[pageIdx]
      const duplicatedElements = targetPage.elements.map((el) => ({
        ...el,
        id: 'el-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),
      }))

      const duplicatedPage = {
        ...targetPage,
        id: 'page-' + Date.now(),
        pageNumber: pageIdx + 2,
        title: `${targetPage.title} (Copy)`,
        elements: duplicatedElements,
      }

      const updated = [
        ...curPages.slice(0, pageIdx + 1),
        duplicatedPage,
        ...curPages.slice(pageIdx + 1),
      ].map((p, idx) => ({ ...p, pageNumber: idx + 1 }))

      pagesRef.current = updated
      setPages(updated)
      pushHistory(updated)
      setActivePageIndex(pageIdx + 1)
      setSelectedElementId(null)
    },
    [pushHistory]
  )

  // ================= ELEMENT ACTIONS =================
  const addElementToPage = useCallback(
    (newElData) => {
      const curPages = pagesRef.current
      const curActiveIdx = activePageIndexRef.current
      const curActivePage = curPages[curActiveIdx] || curPages[0]
      const maxZ = (curActivePage?.elements || []).reduce((acc, el) => Math.max(acc, el.zIndex || 1), 1)
      const newEl = {
        id: 'el-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
        x: 180 + Math.floor(Math.random() * 80),
        y: 100 + Math.floor(Math.random() * 80),
        zIndex: maxZ + 1,
        rotation: 0,
        ...newElData,
      }

      const updated = curPages.map((pg, idx) => {
        if (idx !== curActiveIdx) return pg
        return {
          ...pg,
          elements: [...pg.elements, newEl],
        }
      })
      pagesRef.current = updated
      setPages(updated)
      pushHistory(updated)
      setSelectedElementId(newEl.id)
    },
    [pushHistory]
  )

  const addElementRef = useRef(addElementToPage)
  useEffect(() => {
    addElementRef.current = addElementToPage
  })

  const updateSelectedElement = useCallback(
    (updates, targetId = selectedElementIdRef.current) => {
      if (!targetId) return
      const curPages = pagesRef.current
      const curActiveIdx = activePageIndexRef.current
      const updated = curPages.map((pg, idx) => {
        if (idx !== curActiveIdx) return pg
        return {
          ...pg,
          elements: pg.elements.map((el) => {
            if (el.id === targetId) {
              return { ...el, ...updates }
            }
            return el
          }),
        }
      })
      pagesRef.current = updated
      setPages(updated)
      pushHistory(updated)
    },
    [pushHistory]
  )

  const deleteSelectedElement = useCallback(
    (targetId = selectedElementIdRef.current) => {
      if (!targetId) return
      const curPages = pagesRef.current
      const curActiveIdx = activePageIndexRef.current
      const updated = curPages.map((pg, idx) => {
        if (idx !== curActiveIdx) return pg
        return {
          ...pg,
          elements: pg.elements.filter((el) => el.id !== targetId),
        }
      })
      pagesRef.current = updated
      setPages(updated)
      pushHistory(updated)
      if (selectedElementIdRef.current === targetId) {
        setSelectedElementId(null)
      }
    },
    [pushHistory]
  )

  const handleDeleteCurrentSelected = useCallback(() => {
    deleteSelectedElement(selectedElementIdRef.current)
  }, [deleteSelectedElement])

  const changeLayer = useCallback(
    (direction) => {
      const targetId = selectedElementIdRef.current
      if (!targetId) return
      const curPages = pagesRef.current
      const curActiveIdx = activePageIndexRef.current
      const updated = curPages.map((pg, idx) => {
        if (idx !== curActiveIdx) return pg
        const currentEl = pg.elements.find((e) => e.id === targetId)
        if (!currentEl) return pg

        const newZ = direction === 'up' ? (currentEl.zIndex || 1) + 2 : Math.max(1, (currentEl.zIndex || 1) - 2)
        return {
          ...pg,
          elements: pg.elements.map((el) => (el.id === targetId ? { ...el, zIndex: newZ } : el)),
        }
      })
      pagesRef.current = updated
      setPages(updated)
      pushHistory(updated)
    },
    [pushHistory]
  )

  // ================= MEDIA (uploads, video thumbnails, journal cover) =================
  const [libraryVersion, setLibraryVersion] = useState(0)
  const [thumbnailTarget, setThumbnailTarget] = useState(null) // video element being edited
  const [coverNotice, setCoverNotice] = useState(null)

  const handleUploaded = useCallback((asset, file) => {
    addElementRef.current(elementFromAsset(asset, fileNameWithoutExtension(file)))
    setLibraryVersion((v) => v + 1)
  }, [])
  const { uploads, upload, dismiss } = useMediaUpload({ journalId, onUploaded: handleUploaded })

  const handleSetCover = useCallback(
    async (el) => {
      try {
        await updateJournal(journalId, { cover_image_url: getCoverImageUrl(el) })
        setCoverNotice('Journal cover updated')
      } catch (err) {
        setCoverNotice(getErrorMessage(err, 'Could not update the cover.'))
      }
      setTimeout(() => setCoverNotice(null), 2500)
    },
    [journalId]
  )

  // Video thumbnails are per media asset, so update every element showing that video
  const handleThumbnailSaved = useCallback(
    (mediaId, posterUrl) => {
      const updated = pagesRef.current.map((pg) => ({
        ...pg,
        elements: pg.elements.map((el) => (el.mediaId === mediaId ? { ...el, posterUrl } : el)),
      }))
      pagesRef.current = updated
      setPages(updated)
      pushHistory(updated)
      setLibraryVersion((v) => v + 1)
    },
    [pushHistory]
  )

  const handleDuplicateElement = useCallback(
    (targetId = selectedElementIdRef.current) => {
      if (!targetId) return
      const curPages = pagesRef.current
      const curActiveIdx = activePageIndexRef.current
      const curActivePage = curPages[curActiveIdx] || curPages[0]
      const currentEl = curActivePage?.elements.find((el) => el.id === targetId)
      if (!currentEl) return

      const maxZ = (curActivePage?.elements || []).reduce((acc, el) => Math.max(acc, el.zIndex || 1), 1)
      const newEl = {
        ...currentEl,
        id: 'el-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
        x: (currentEl.x || 0) + 20,
        y: (currentEl.y || 0) + 20,
        zIndex: maxZ + 1,
      }

      const updated = curPages.map((pg, idx) => {
        if (idx !== curActiveIdx) return pg
        return {
          ...pg,
          elements: [...pg.elements, newEl],
        }
      })
      pagesRef.current = updated
      setPages(updated)
      pushHistory(updated)
      setSelectedElementId(newEl.id)
    },
    [pushHistory]
  )

  const handleViewJournal = useCallback(() => {
    if (!onView) return
    const snapshot = {
      ...journal,
      id: journalId || journal?.id,
      title: scrapbookTitle,
      pages: pagesRef.current,
    }
    if (journalId) {
      setCachedJournal(journalId, { title: scrapbookTitle, pages: pagesRef.current })
    }
    onView(snapshot)
  }, [journal, journalId, onView, scrapbookTitle])

  // 4. Global Keyboard Shortcuts Hook
  useKeyboardShortcuts({
    selectedElementId,
    selectedElement,
    deleteSelectedElement,
    updateSelectedElement,
    handleDuplicateElement,
    handleUndo,
    handleRedo,
    setSelectedElementId,
  })

  return (
    <div className="min-h-screen bg-stone-900 text-stone-800 flex flex-col font-sans select-none overflow-hidden h-screen">
      {/* 1. TOP EDITING TOOLBAR */}
      <TopEditingToolbar
        scrapbookTitle={scrapbookTitle}
        setScrapbookTitle={setScrapbookTitle}
        isEditingTitle={isEditingTitle}
        setIsEditingTitle={setIsEditingTitle}
        onBack={onBack}
        onViewJournal={onView ? handleViewJournal : undefined}
        saveStatus={saveStatus}
        selectedElement={selectedElement}
        updateSelectedElement={updateSelectedElement}
        deleteSelectedElement={handleDeleteCurrentSelected}
        changeLayer={changeLayer}
        activePage={activePage}
        setPages={setPages}
        activePageIndex={activePageIndex}
        addElementToPage={addElementToPage}
        zoomLevel={zoomLevel}
        setZoomLevel={setZoomLevel}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={canUndo}
        canRedo={canRedo}
        onSetCover={handleSetCover}
        onChooseThumbnail={setThumbnailTarget}
        coverNotice={coverNotice}
      />

      {/* MAIN WORKSPACE AREA */}
      <div className="flex-1 flex overflow-hidden relative bg-[#23201d]">
        {/* 2. LEFT ASSET SIDEBAR */}
        <AssetSidebar
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
          activeSidebarTab={activeSidebarTab}
          setActiveSidebarTab={setActiveSidebarTab}
          addElementToPage={addElementToPage}
          journalId={journalId}
          uploads={uploads}
          onUpload={upload}
          onDismissUpload={dismiss}
          libraryVersion={libraryVersion}
        />

        {/* 3. MIDDLE CANVAS */}
        <ScrapbookCanvas
          zoomLevel={zoomLevel}
          activePage={activePage}
          pageCount={pages.length}
          selectedElementId={selectedElementId}
          setSelectedElementId={setSelectedElementId}
          transformState={transformState}
          onStartMove={handleStartMove}
          onStartResize={handleStartResize}
          onStartRotate={handleStartRotate}
          canvasRef={canvasRef}
          updateSelectedElement={updateSelectedElement}
          deleteSelectedElement={deleteSelectedElement}
          onAddNewPage={handleAddNewPage}
          getPatternBg={getPatternBg}
        />
      </div>

      {/* 4. BOTTOM PAGE FILMSTRIP */}
      <BottomFilmstrip
        pages={pages}
        activePageIndex={activePageIndex}
        setActivePageIndex={setActivePageIndex}
        setSelectedElementId={setSelectedElementId}
        bottomScrollRef={bottomScrollRef}
        handleDuplicatePage={handleDuplicatePage}
        handleDeletePage={handleDeletePage}
        handleAddNewPage={handleAddNewPage}
      />

      {thumbnailTarget && (
        <VideoThumbnailPicker
          element={thumbnailTarget}
          onSaved={(posterUrl) => handleThumbnailSaved(thumbnailTarget.mediaId, posterUrl)}
          onClose={() => setThumbnailTarget(null)}
        />
      )}
    </div>
  )
}

