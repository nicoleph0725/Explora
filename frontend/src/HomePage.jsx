import { useState, useEffect, useCallback } from 'react'
import Navbar from './Navbar'
import { JournalCard, NewJournalCard } from './JournalCard'
import JournalDetailsModal from './JournalDetailsModal'
import { createJournalWithDetails, saveJournalDetails } from './journalDetails'
import {
  getCurrentUser,
  getErrorMessage,
  getJournals,
  getJournal,
  getCachedJournal,
  isUUID,
  deleteJournal as apiDeleteJournal,
  syncPendingDrafts,
  TOKEN_KEY,
  USER_NAME_KEY,
} from './api'
import { SparkleIcon, WarningIcon } from './ui/icons'

const SERVER_UNREACHABLE = 'Unable to connect to the server. Please check your connection and try again.'

export default function HomePage({
  onLogout,
  onNavigate,
  userName,
  onUserNameChange,
  onOpenScrapbook,
  onViewScrapbook,
  onPrefetchViewer,
  onPrefetchEditor,
}) {
  const [user, setUser] = useState(null)
  const [journals, setJournals] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState(null)

  // The backend returns journals already sorted by most recently updated.
  // State is only set after the request settles, so this is safe to call from an effect.
  const fetchJournals = useCallback(
    () =>
      // Save any edits a previous session left in localStorage first, so the list is up to date
      syncPendingDrafts()
        .then(getJournals)
        .then((data) => setJournals(Array.isArray(data) ? data : []))
        .catch((err) => {
          console.error('Could not fetch journals:', err)
          setErrorMessage(getErrorMessage(err, SERVER_UNREACHABLE))
          setJournals([])
        })
        .finally(() => setIsLoading(false)),
    []
  )

  const handleRetry = () => {
    setIsLoading(true)
    setErrorMessage(null)
    fetchJournals()
  }

  useEffect(() => {
    let isMounted = true
    if (localStorage.getItem(TOKEN_KEY)) {
      getCurrentUser()
        .then((userData) => {
          if (!isMounted) return
          setUser(userData)
          if (userData?.full_name) {
            localStorage.setItem(USER_NAME_KEY, userData.full_name)
            onUserNameChange?.(userData.full_name)
          }
        })
        .catch((err) => console.error('Failed to fetch user profile:', err))
    }
    fetchJournals()
    return () => {
      isMounted = false
    }
  }, [fetchJournals, onUserNameChange])

  const fullName = user?.full_name || userName || localStorage.getItem(USER_NAME_KEY) || user?.email || null

  const handlePrefetchJournal = useCallback((scrapbook) => {
    const id = scrapbook?.id
    if (isUUID(id) && !getCachedJournal(id)) {
      getJournal(id).catch(() => {})
    }
  }, [])

  // The details dialog: null, { mode: 'create' } or { mode: 'edit', journal }
  const [detailsDialog, setDetailsDialog] = useState(null)
  const closeDetails = useCallback(() => setDetailsDialog(null), [])

  // A new journal is only created once the dialog is saved or skipped, so closing it creates nothing
  const createAndOpen = async (values) => {
    const { journal, coverError } = await createJournalWithDetails(values)
    if (coverError) {
      alert(`Your journal was created, but the cover image could not be uploaded: ${getErrorMessage(coverError, coverError.message)}`)
    }
    setDetailsDialog(null)
    onOpenScrapbook(journal)
  }

  const saveDetails = async (values) => {
    const { pages, ...updated } = await saveJournalDetails(detailsDialog.journal.id, values) // eslint-disable-line no-unused-vars
    // List entries are summaries; keep it that way so the viewer still loads full pages
    setJournals((prev) => prev.map((j) => (j.id === updated.id ? { ...j, ...updated } : j)))
    setDetailsDialog(null)
  }

  const handleDeleteJournal = async (journalId) => {
    if (!window.confirm('Are you sure you want to delete this scrapbook journal?')) {
      return
    }

    try {
      await apiDeleteJournal(journalId)
      setJournals((prev) => prev.filter((j) => j.id !== journalId))
    } catch (err) {
      console.error('Failed to delete journal:', err)
      alert(getErrorMessage(err, 'Failed to delete journal from server. Please try again.'))
    }
  }

  return (
    <div className="min-h-screen bg-beige-light font-sans relative overflow-hidden flex flex-col">
      {/* Background Decorative Accents */}
      <div className="absolute top-20 right-10 w-72 h-72 rounded-full bg-terracotta/5 blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-20 left-10 w-80 h-80 rounded-full bg-sage/10 blur-3xl pointer-events-none"></div>

      <Navbar
        onLogout={onLogout}
        user={user}
        userName={userName}
        currentView="home"
        onNavigate={onNavigate}
      />

      <main className="flex-1 w-full max-w-5xl mx-auto px-6 pt-10 pb-16">
        {/* Header Banner */}
        <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-dashed border-beige-dark">
          <div>
            {fullName && (
              <p className="font-handwriting text-2xl sm:text-3xl text-terracotta font-bold mb-1 inline-flex items-center gap-1.5">
                <span>Welcome back, {fullName}!</span>
                <SparkleIcon size={22} weight="duotone" />
              </p>
            )}

            <h1 className="font-serif text-4xl sm:text-5xl font-bold text-maroon-dark tracking-tight">
              My Travel Scrapbooks
            </h1>
            <p className="font-handwriting text-xl text-stone-600 mt-1">
              Documenting your journey across the globe, one memory at a time.
            </p>
          </div>
        </div>

        {/* Main Content: Error Message, Loading Spinner, or Journals Grid */}
        {errorMessage ? (
          <div className="py-20 flex flex-col items-center justify-center text-center bg-parchment/60 rounded-xl border border-dashed border-red-300 p-8 shadow-xs">
            <WarningIcon size={40} weight="duotone" className="text-terracotta mb-3" />
            <h3 className="font-serif font-bold text-xl text-maroon-dark mb-1">
              {errorMessage}
            </h3>
            <p className="font-sans text-stone-600 max-w-md mb-6 text-sm">
              We couldn't connect to your travel vault. Please verify your internet connection.
            </p>
            <button
              onClick={handleRetry}
              className="px-6 py-2.5 rounded-full bg-maroon hover:bg-maroon-dark text-white font-bold text-xs shadow-md transition cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        ) : isLoading ? (
          <div className="py-24 flex flex-col items-center justify-center text-center">
            <div className="w-10 h-10 border-4 border-maroon/20 border-t-maroon rounded-full animate-spin mb-4"></div>
            <p className="font-serif font-bold text-xl text-maroon-dark">Opening your travel trunk...</p>
            <p className="font-handwriting text-base text-stone-500 mt-1">Retrieving your scrapbooks & memories</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {journals.map((scrapbook, idx) => (
              <JournalCard
                key={scrapbook.id}
                scrapbook={scrapbook}
                index={idx}
                onView={onViewScrapbook}
                onEdit={onOpenScrapbook}
                onEditDetails={(journal) => setDetailsDialog({ mode: 'edit', journal })}
                onDelete={handleDeleteJournal}
                onPrefetchViewer={onPrefetchViewer}
                onPrefetchEditor={onPrefetchEditor}
                onPrefetchJournal={handlePrefetchJournal}
              />
            ))}
            <NewJournalCard onClick={() => setDetailsDialog({ mode: 'create' })} />
          </div>
        )}
      </main>

      <footer className="w-full max-w-5xl mx-auto px-6 py-5 border-t border-beige-dark/50 text-xs text-stone-500 flex items-center justify-between gap-4">
        <span>© {new Date().getFullYear()} Explora</span>
        <div className="flex items-center gap-3">
          <a href="#privacy" className="hover:text-maroon underline-offset-2 hover:underline transition-colors">
            Privacy
          </a>
          <span aria-hidden="true">·</span>
          <a href="#terms" className="hover:text-maroon underline-offset-2 hover:underline transition-colors">
            Terms
          </a>
        </div>
      </footer>

      {detailsDialog && (
        <JournalDetailsModal
          key={detailsDialog.journal?.id ?? 'new'}
          mode={detailsDialog.mode}
          journal={detailsDialog.journal}
          onSubmit={detailsDialog.mode === 'create' ? createAndOpen : saveDetails}
          onSkip={() => createAndOpen()}
          onClose={closeDetails}
        />
      )}
    </div>
  )
}
