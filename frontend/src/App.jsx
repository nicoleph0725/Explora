import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { clearJournalCache, TOKEN_KEY, UNAUTHORIZED_EVENT } from './api'
import Homepage from './homepage.jsx'
import LoginPage from './login.jsx'
import LoadingScreen from './ui/LoadingScreen'

const loadJournalViewer = () => import('./journal/JournalViewer.jsx')
const loadScrapbookEditor = () => import('./scrapbook')

const JournalViewer = lazy(loadJournalViewer)
const ScrapbookEditor = lazy(loadScrapbookEditor)

function runWhenIdle(fn) {
  if (typeof window === 'undefined') return () => {}
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(fn, { timeout: 1500 })
    return () => window.cancelIdleCallback(id)
  }
  const id = setTimeout(fn, 200)
  return () => clearTimeout(id)
}

export default function App() {
  // Check if a token exists in localStorage on initial load
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return Boolean(localStorage.getItem(TOKEN_KEY))
  })

  const [currentView, setCurrentView] = useState('home') // 'home' | 'viewer' | 'editor'
  const [selectedScrapbook, setSelectedScrapbook] = useState(null)

  const handleLogout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem('user_full_name')
    clearJournalCache()
    setIsLoggedIn(false)
    setCurrentView('home')
    setSelectedScrapbook(null)
  }, [])

  // The API client fires this when the session expires (any 401), e.g. mid-autosave
  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, handleLogout)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleLogout)
  }, [handleLogout])

  // Warm the viewer and editor chunks when idle so switching views never waits on network
  useEffect(() => {
    if (!isLoggedIn) return
    return runWhenIdle(() => {
      loadJournalViewer()
      loadScrapbookEditor()
    })
  }, [isLoggedIn, currentView])

  const handleOpenScrapbook = useCallback((scrapbook) => {
    setSelectedScrapbook(scrapbook)
    setCurrentView('editor')
  }, [])

  const handleViewScrapbook = useCallback((scrapbook) => {
    setSelectedScrapbook(scrapbook)
    setCurrentView('viewer')
  }, [])

  const handleBackToHome = useCallback(() => {
    setCurrentView('home')
    setSelectedScrapbook(null)
  }, [])

  if (!isLoggedIn) {
    return <LoginPage onLogin={() => setIsLoggedIn(true)} />
  }

  if (currentView === 'viewer') {
    return (
      <Suspense fallback={<LoadingScreen onBack={handleBackToHome} />}>
        <JournalViewer
          scrapbook={selectedScrapbook}
          onBack={handleBackToHome}
          onEdit={handleOpenScrapbook}
          onPrefetchEdit={loadScrapbookEditor}
        />
      </Suspense>
    )
  }

  if (currentView === 'editor') {
    return (
      <Suspense fallback={<LoadingScreen onBack={handleBackToHome} />}>
        <ScrapbookEditor
          scrapbook={selectedScrapbook}
          onBack={handleBackToHome}
          onView={handleViewScrapbook}
        />
      </Suspense>
    )
  }

  return (
    <Homepage
      onLogout={handleLogout}
      onOpenScrapbook={handleOpenScrapbook}
      onViewScrapbook={handleViewScrapbook}
      onPrefetchViewer={loadJournalViewer}
      onPrefetchEditor={loadScrapbookEditor}
    />
  )
}


