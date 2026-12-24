import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { clearAllDrafts, clearJournalCache, TOKEN_KEY, UNAUTHORIZED_EVENT, USER_NAME_KEY } from './api'
import HomePage from './HomePage'
import LoginPage from './LoginPage'
import LegalPage from './legal/LegalPage'
import ResetPasswordPage from './auth/ResetPasswordPage'
import AboutPage from './about/AboutPage'
import ProfilePage from './profile/ProfilePage'
import demoJournal from './demo/demoJournal.json'
import LoadingScreen from './ui/LoadingScreen'

const loadJournalViewer = () => import('./journal/JournalViewer')
const loadScrapbookEditor = () => import('./scrapbook')

const JournalViewer = lazy(loadJournalViewer)
const ScrapbookEditor = lazy(loadScrapbookEditor)

function getRouteFromHash() {
  const hash = window.location.hash
  const lower = hash.toLowerCase()
  if (lower === '#privacy') return { type: 'legal', page: 'privacy' }
  if (lower === '#terms') return { type: 'legal', page: 'terms' }
  if (lower.startsWith('#reset-password')) {
    const token = new URLSearchParams(hash.split('?')[1] || '').get('token')?.trim() || ''
    return { type: 'reset-password', token }
  }
  return null
}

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
  const [userName, setUserName] = useState(() => localStorage.getItem(USER_NAME_KEY) || '')

  const [hashRoute, setHashRoute] = useState(getRouteFromHash)
  const [loginInitialMode, setLoginInitialMode] = useState('signup')
  const [showDemo, setShowDemo] = useState(false) // logged-out demo journal
  const [currentView, setCurrentView] = useState('home') // 'home' | 'viewer' | 'editor' | 'about' | 'profile'
  const [selectedScrapbook, setSelectedScrapbook] = useState(null)

  useEffect(() => {
    const onHashChange = () => setHashRoute(getRouteFromHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const handleCloseLegal = useCallback(() => {
    window.location.hash = ''
    setHashRoute(null)
  }, [])

  const handleUserNameChange = useCallback((nextName) => {
    const value = nextName || ''
    if (value) {
      localStorage.setItem(USER_NAME_KEY, value)
    }
    setUserName(value)
  }, [])

  const handleLogout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_NAME_KEY)
    clearJournalCache()
    setIsLoggedIn(false)
    setUserName('')
    setCurrentView('home')
    setSelectedScrapbook(null)
  }, [])

  const handleResetSuccess = useCallback(() => {
    clearJournalCache()
    setHashRoute(null)
    setShowDemo(false)
    setLoginInitialMode('signup')
    setUserName(localStorage.getItem(USER_NAME_KEY) || '')
    setIsLoggedIn(true)
    setCurrentView('home')
    setSelectedScrapbook(null)
  }, [])

  const handleRequestNewLink = useCallback(() => {
    setHashRoute(null)
    setShowDemo(false)
    setLoginInitialMode('forgot')
    if (isLoggedIn) {
      handleLogout()
    }
  }, [isLoggedIn, handleLogout])

  // Choosing to log out also wipes local drafts. An expired session (below) keeps
  // them, so edits that failed to save are restored after logging back in.
  const handleExplicitLogout = useCallback(() => {
    clearAllDrafts()
    handleLogout()
  }, [handleLogout])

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

  const handleNavigate = useCallback((view) => {
    setCurrentView(view)
    if (view !== 'viewer' && view !== 'editor') {
      setSelectedScrapbook(null)
    }
  }, [])

  if (hashRoute?.type === 'reset-password') {
    return (
      <ResetPasswordPage
        key={hashRoute.token}
        token={hashRoute.token}
        onSuccess={handleResetSuccess}
        onRequestNewLink={handleRequestNewLink}
      />
    )
  }

  if (hashRoute?.type === 'legal') {
    return <LegalPage page={hashRoute.page} onBack={handleCloseLegal} />
  }

  if (!isLoggedIn && showDemo) {
    return (
      <Suspense fallback={<LoadingScreen onBack={() => setShowDemo(false)} />}>
        <JournalViewer scrapbook={demoJournal} onBack={() => setShowDemo(false)} backLabel="Back to sign up" />
      </Suspense>
    )
  }

  if (!isLoggedIn) {
    return (
      <LoginPage
        key={loginInitialMode}
        initialMode={loginInitialMode}
        onViewDemo={() => setShowDemo(true)}
        onLogin={() => {
          setShowDemo(false)
          setLoginInitialMode('signup')
          setUserName(localStorage.getItem(USER_NAME_KEY) || '')
          setIsLoggedIn(true)
        }}
      />
    )
  }

  if (currentView === 'about') {
    return (
      <AboutPage
        onLogout={handleExplicitLogout}
        onNavigate={handleNavigate}
        userName={userName}
      />
    )
  }

  if (currentView === 'profile') {
    return (
      <ProfilePage
        onLogout={handleExplicitLogout}
        onNavigate={handleNavigate}
        userName={userName}
        onUserNameChange={handleUserNameChange}
      />
    )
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
    <HomePage
      onLogout={handleExplicitLogout}
      onNavigate={handleNavigate}
      userName={userName}
      onUserNameChange={handleUserNameChange}
      onOpenScrapbook={handleOpenScrapbook}
      onViewScrapbook={handleViewScrapbook}
      onPrefetchViewer={loadJournalViewer}
      onPrefetchEditor={loadScrapbookEditor}
    />
  )
}


