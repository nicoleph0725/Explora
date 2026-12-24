import { useState, useRef, useEffect, useCallback } from 'react'
import { getErrorMessage, readDraft, setCachedJournal, updateJournal } from '../api'
import { elementFromAsset, getCoverImageUrl } from '../media/mediaElements'
import { fileNameWithoutExtension } from '../media/mediaFiles'
import { useMediaUpload } from '../media/useMediaUpload'
import VideoThumbnailPicker from '../media/VideoThumbnailPicker'
import TopEditingToolbar from './components/TopEditingToolbar'
import AssetSidebar from './components/AssetSidebar'
import ScrapbookCanvas from './components/ScrapbookCanvas'
import BottomFilmstrip from './components/BottomFilmstrip'

import { useScrapbookHistory } from './hooks/useScrapbookHistory'
import { useScrapbookAutosave } from './hooks/useScrapbookAutosave'
import { useElementTransform } from './hooks/useElementTransform'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { usePageActions } from './hooks/usePageActions'
import { useElementActions } from './hooks/useElementActions'
import { createPage } from './pageFactory'

/**
 * The scrapbook editor for one loaded journal (see ScrapbookEditor for loading).
 */
export default function EditorWorkspace({ journal, onBack, onView }) {
  const [journalId, setJournalId] = useState(journal?.id || null)
  // Edits that never reached the backend (refresh, closed tab, expired login) win over the server copy
  const [restoredDraft] = useState(() => readDraft(journal?.id))
  const [pages, setPages] = useState(() => {
    if (restoredDraft) return restoredDraft.pages
    return journal?.pages?.length ? structuredClone(journal.pages) : [createPage(1)]
  })

  const [activePageIndex, setActivePageIndex] = useState(0)
  const [selectedElementId, setSelectedElementId] = useState(null)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [activeSidebarTab, setActiveSidebarTab] = useState('photos')
  const [scrapbookTitle, setScrapbookTitle] = useState(restoredDraft?.title || journal?.title || 'My Scrapbook')
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [zoomLevel, setZoomLevel] = useState(100)
  const [dismissedSmallScreenNotice, setDismissedSmallScreenNotice] = useState(false)

  const canvasRef = useRef(null)
  const bottomScrollRef = useRef(null)

  // Latest values for stable callbacks (they read these instead of closing over state)
  const pagesRef = useRef(pages)
  const activePageIndexRef = useRef(activePageIndex)
  const selectedElementIdRef = useRef(selectedElementId)
  useEffect(() => {
    pagesRef.current = pages
    activePageIndexRef.current = activePageIndex
    selectedElementIdRef.current = selectedElementId
  }, [pages, activePageIndex, selectedElementId])

  const activePage = pages[activePageIndex] || pages[0]
  const selectedElement = activePage?.elements.find((el) => el.id === selectedElementId)

  // Undo/redo
  const { canUndo, canRedo, pushHistory, handleUndo, handleRedo, pagesBeforeTransformRef } = useScrapbookHistory({
    initialPages: pages,
    pagesRef,
    setPages,
    setSelectedElementId,
  })

  // Immediate cache + localStorage draft, debounced backend write
  const { saveStatus } = useScrapbookAutosave({
    pages,
    scrapbookTitle,
    journalId,
    setJournalId,
    scrapbook: journal,
    initialDirty: Boolean(restoredDraft),
  })

  // Drag, rotate and corner resize on the canvas
  const { transformState, handleStartMove, handleStartRotate, handleStartResize } = useElementTransform({
    pagesRef,
    setPages,
    activePageIndex,
    setSelectedElementId,
    zoomLevel,
    pushHistory,
    pagesBeforeTransformRef,
    canvasRef,
  })

  // Every edit goes through here so the ref, React state, and undo history stay in sync
  const commitPages = useCallback(
    (updated) => {
      pagesRef.current = updated
      setPages(updated)
      pushHistory(updated)
    },
    [pushHistory]
  )

  const mapActivePage = useCallback(
    (fn) => {
      const activeIdx = activePageIndexRef.current
      commitPages(pagesRef.current.map((pg, idx) => (idx === activeIdx ? fn(pg) : pg)))
    },
    [commitPages]
  )

  const updateActivePage = useCallback((updates) => mapActivePage((pg) => ({ ...pg, ...updates })), [mapActivePage])

  const { handleAddNewPage, handleDeletePage, handleDuplicatePage } = usePageActions({
    pagesRef,
    activePageIndexRef,
    commitPages,
    setActivePageIndex,
    setSelectedElementId,
    bottomScrollRef,
  })

  const { addElementToPage, updateSelectedElement, deleteSelectedElement, duplicateElement, changeLayer } =
    useElementActions({
      pagesRef,
      activePageIndexRef,
      selectedElementIdRef,
      mapActivePage,
      setSelectedElementId,
    })

  // The toolbar's delete button passes a click event, which must not be read as a target id
  const handleDeleteCurrentSelected = useCallback(() => deleteSelectedElement(), [deleteSelectedElement])

  const addElementRef = useRef(addElementToPage)
  useEffect(() => {
    addElementRef.current = addElementToPage
  })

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
      commitPages(
        pagesRef.current.map((pg) => ({
          ...pg,
          elements: pg.elements.map((el) => (el.mediaId === mediaId ? { ...el, posterUrl } : el)),
        }))
      )
      setLibraryVersion((v) => v + 1)
    },
    [commitPages]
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

  // Delete, duplicate, nudge, undo/redo from the keyboard
  useKeyboardShortcuts({
    selectedElementId,
    selectedElement,
    deleteSelectedElement,
    updateSelectedElement,
    duplicateElement,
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
        onUpdatePage={updateActivePage}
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

      {!dismissedSmallScreenNotice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Small screen notice"
          className="fixed inset-0 z-[60] md:hidden flex items-center justify-center bg-stone-950/75 backdrop-blur-xs p-6"
        >
          <div className="bg-parchment border border-beige-dark rounded-2xl shadow-2xl p-6 max-w-sm w-full text-center space-y-4">
            <h2 className="font-serif text-xl font-bold text-maroon-dark">Best on a larger screen</h2>
            <p className="text-sm text-stone-700 leading-relaxed">
              Explora&apos;s editor works best on a larger screen. You can still view your journals on your phone.
            </p>
            <button
              type="button"
              onClick={() => setDismissedSmallScreenNotice(true)}
              className="w-full py-2.5 px-4 rounded-xl bg-maroon hover:bg-maroon-dark text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
            >
              Continue anyway
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

