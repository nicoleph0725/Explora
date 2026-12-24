import { useCallback, useEffect, useRef, useState } from 'react'
import Navbar from '../Navbar'
import {
  deleteAccount,
  getCurrentUser,
  getErrorMessage,
  getJournals,
  updateProfile,
  USER_NAME_KEY,
} from '../api'
import BackToDashboardButton from '../ui/BackToDashboardButton'
import FormField from '../ui/FormField'
import Modal from '../ui/Modal'
import { CheckIcon, DeleteIcon, LockIcon, UserIcon, WarningIcon } from '../ui/icons'

const LOAD_ERROR_FALLBACK = 'Could not load your profile. Please check your connection and try again.'

function formatMemberSince(createdAt) {
  if (!createdAt) return null
  const date = new Date(createdAt)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

export default function ProfilePage({ onLogout, onNavigate, userName, onUserNameChange }) {
  const [user, setUser] = useState(null)
  const [journalCount, setJournalCount] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [fullName, setFullName] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saved, setSaved] = useState(false)
  const savedTimerRef = useRef(null)

  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    window.scrollTo(0, 0)
    return () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current)
    }
  }, [])

  const loadProfileData = useCallback(() => {
    return Promise.all([
      getCurrentUser(),
      getJournals()
        .then((list) => (Array.isArray(list) ? list.length : null))
        .catch(() => null),
    ])
  }, [])

  useEffect(() => {
    let isMounted = true
    loadProfileData()
      .then(([userData, count]) => {
        if (!isMounted) return
        setUser(userData)
        setFullName(userData?.full_name ?? '')
        setJournalCount(count)
        if (userData?.full_name) {
          localStorage.setItem(USER_NAME_KEY, userData.full_name)
          onUserNameChange?.(userData.full_name)
        }
      })
      .catch((err) => {
        if (!isMounted) return
        setLoadError(getErrorMessage(err, LOAD_ERROR_FALLBACK))
      })
      .finally(() => {
        if (isMounted) setIsLoading(false)
      })
    return () => {
      isMounted = false
    }
  }, [loadProfileData, onUserNameChange])

  const handleRetry = () => {
    setIsLoading(true)
    setLoadError('')
    loadProfileData()
      .then(([userData, count]) => {
        setUser(userData)
        setFullName(userData?.full_name ?? '')
        setJournalCount(count)
        if (userData?.full_name) {
          localStorage.setItem(USER_NAME_KEY, userData.full_name)
          onUserNameChange?.(userData.full_name)
        }
      })
      .catch((err) => {
        setLoadError(getErrorMessage(err, LOAD_ERROR_FALLBACK))
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  const handleNameChange = (e) => {
    setFullName(e.target.value)
    setSaveError('')
    if (saved) setSaved(false)
  }

  const handleSaveName = async (e) => {
    e.preventDefault()
    const trimmed = fullName.trim()
    if (!trimmed) {
      setSaveError('Please enter your name.')
      return
    }

    setSaveError('')
    setSaved(false)
    setIsSaving(true)
    try {
      const updated = await updateProfile(trimmed)
      const nextName = updated?.full_name ?? trimmed
      setUser((prev) => ({ ...prev, ...updated, full_name: nextName }))
      setFullName(nextName)
      localStorage.setItem(USER_NAME_KEY, nextName)
      onUserNameChange?.(nextName)
      setSaved(true)
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current)
      savedTimerRef.current = setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setSaveError(getErrorMessage(err, 'Could not update your name. Please try again.'))
    } finally {
      setIsSaving(false)
    }
  }

  const openDeleteModal = () => {
    setDeleteError('')
    setShowDeleteModal(true)
  }

  const closeDeleteModal = () => {
    if (isDeleting) return
    setShowDeleteModal(false)
    setDeleteError('')
  }

  const handleConfirmDelete = async () => {
    setDeleteError('')
    setIsDeleting(true)
    try {
      await deleteAccount()
      setShowDeleteModal(false)
      onLogout?.()
    } catch (err) {
      setDeleteError(getErrorMessage(err, 'Could not delete your account. Please try again.'))
    } finally {
      setIsDeleting(false)
    }
  }

  const memberSince = formatMemberSince(user?.created_at)

  return (
    <div className="min-h-screen bg-beige-light font-sans relative overflow-hidden flex flex-col">
      <div className="absolute top-20 right-10 w-72 h-72 rounded-full bg-terracotta/5 blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-20 left-10 w-80 h-80 rounded-full bg-sage/10 blur-3xl pointer-events-none"></div>

      <Navbar
        onLogout={onLogout}
        user={user}
        userName={userName}
        currentView="profile"
        onNavigate={onNavigate}
      />

      {/* Lined up with the navbar logo, outside the content column */}
      <div className="w-full max-w-6xl mx-auto px-6 pt-6 z-10">
        <BackToDashboardButton onClick={() => onNavigate?.('home')} />
      </div>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 pt-6 pb-16 z-10">
        <div className="mb-8 pb-6 border-b border-dashed border-beige-dark">
          <span className="font-mono text-[10px] tracking-widest uppercase text-terracotta font-bold">
            Explorer Passport
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-maroon-dark tracking-tight mt-1">
            Your Profile
          </h1>
          <p className="font-handwriting text-xl text-stone-600 mt-1">
            Manage your account details and travel journal settings.
          </p>
        </div>

        {loadError ? (
          <div className="py-16 flex flex-col items-center justify-center text-center bg-parchment/80 rounded-2xl border border-dashed border-red-300 p-8 shadow-xs">
            <WarningIcon size={40} weight="duotone" className="text-terracotta mb-3" />
            <h2 className="font-serif font-bold text-xl text-maroon-dark mb-1">
              {loadError}
            </h2>
            <p className="font-sans text-stone-600 max-w-md mb-6 text-sm">
              We couldn&apos;t load your account details right now.
            </p>
            <button
              type="button"
              onClick={handleRetry}
              className="px-6 py-2.5 rounded-full bg-maroon hover:bg-maroon-dark text-white font-bold text-xs shadow-md transition cursor-pointer"
            >
              Try again
            </button>
          </div>
        ) : isLoading ? (
          <div className="py-24 flex flex-col items-center justify-center text-center">
            <div className="w-10 h-10 border-4 border-maroon/20 border-t-maroon rounded-full animate-spin mb-4"></div>
            <p className="font-serif font-bold text-xl text-maroon-dark">Opening your passport...</p>
            <p className="font-handwriting text-base text-stone-500 mt-1">Loading your account details</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Summary Passport Card */}
            <section className="relative bg-parchment rounded-2xl shadow-xl shadow-maroon/5 border border-beige-dark p-6 sm:p-8">
              <div className="w-24 h-5 washi-tape absolute -top-2.5 left-1/2 -translate-x-1/2 rotate-[-1.5deg]"></div>

              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-14 h-14 rounded-full bg-beige-medium border border-beige-dark flex items-center justify-center text-maroon shrink-0">
                    <UserIcon size={28} weight="duotone" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-serif text-2xl font-bold text-maroon-dark truncate">
                      {user?.full_name || 'Explorer'}
                    </h2>
                    <p className="text-sm text-stone-600 truncate">{user?.email}</p>
                  </div>
                </div>

                <div className="hidden sm:flex passport-stamp text-[8px] w-14 h-14 p-0 leading-tight shrink-0 border-stamp-blue/70 text-stamp-blue rotate-[8deg]">
                  <span>EXPLORA</span>
                  <span className="text-[7px] font-sans">MEMBER</span>
                </div>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6 pt-6 border-t border-dashed border-beige-dark">
                <div className="rounded-xl bg-beige-light/80 border border-beige-dark/70 px-4 py-3">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-stone-500 font-bold">
                    Member since
                  </dt>
                  <dd className="font-serif text-lg font-bold text-maroon-dark mt-0.5">
                    {memberSince || '—'}
                  </dd>
                </div>

                {journalCount !== null && (
                  <div className="rounded-xl bg-beige-light/80 border border-beige-dark/70 px-4 py-3">
                    <dt className="font-mono text-[10px] uppercase tracking-wider text-stone-500 font-bold">
                      Travel journals
                    </dt>
                    <dd className="font-serif text-lg font-bold text-maroon-dark mt-0.5">
                      {journalCount} {journalCount === 1 ? 'journal' : 'journals'}
                    </dd>
                  </div>
                )}
              </dl>
            </section>

            {/* Edit Account Details */}
            <section className="bg-parchment rounded-2xl shadow-xl shadow-maroon/5 border border-beige-dark p-6 sm:p-8">
              <span className="font-mono text-[10px] tracking-widest uppercase text-terracotta font-bold">
                Account details
              </span>
              <h2 className="font-serif text-xl font-bold text-maroon-dark mt-1">
                Personal information
              </h2>

              <form onSubmit={handleSaveName} className="space-y-4 mt-5">
                {saveError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2 shadow-2xs">
                    <WarningIcon size={16} weight="bold" className="shrink-0" />
                    <span>{saveError}</span>
                  </div>
                )}

                <FormField
                  required
                  maxLength={120}
                  label="Full Name"
                  type="text"
                  value={fullName}
                  onChange={handleNameChange}
                  placeholder="Your name"
                />

                <div>
                  <span className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1 font-mono">
                    Email Address
                  </span>
                  <input
                    type="email"
                    value={user?.email ?? ''}
                    readOnly
                    disabled
                    aria-describedby="email-readonly-note"
                    className="w-full px-4 py-3 rounded-xl border border-beige-dark/80 bg-beige-medium/60 text-stone-600 text-sm cursor-not-allowed"
                  />
                  <p id="email-readonly-note" className="text-[11px] font-mono text-stone-500 mt-1.5">
                    Your email address is fixed to your account and can&apos;t be changed.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={isSaving || !fullName.trim()}
                    className="px-5 py-2.5 rounded-xl bg-maroon hover:bg-maroon-dark text-white font-bold text-xs sm:text-sm shadow-sm hover:shadow-md transition-all cursor-pointer border border-maroon-dark disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isSaving ? 'Saving...' : 'Save changes'}
                  </button>

                  {saved && (
                    <span
                      role="status"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sage-light border border-sage/30 text-sage font-mono text-xs font-bold"
                    >
                      <CheckIcon size={14} weight="bold" />
                      <span>Saved</span>
                    </span>
                  )}
                </div>
              </form>
            </section>

            {/* Your Data */}
            <section className="bg-parchment rounded-2xl shadow-xl shadow-maroon/5 border border-beige-dark p-6 sm:p-8">
              <div className="flex items-center gap-2 text-terracotta">
                <LockIcon size={15} weight="duotone" />
                <span className="font-mono text-[10px] tracking-widest uppercase font-bold">
                  Privacy &amp; legal
                </span>
              </div>
              <h2 className="font-serif text-xl font-bold text-maroon-dark mt-1">
                Your data
              </h2>
              <p className="text-sm text-stone-600 leading-relaxed mt-2">
                Your journals and uploads belong to you. Read how Explora stores your information and the terms for using the app.
              </p>
              <div className="flex flex-wrap items-center gap-3 mt-4">
                <a
                  href="#privacy"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-maroon hover:text-maroon-dark bg-beige-light hover:bg-beige-medium px-4 py-2 rounded-full border border-beige-dark transition-colors"
                >
                  Privacy Policy
                </a>
                <a
                  href="#terms"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-maroon hover:text-maroon-dark bg-beige-light hover:bg-beige-medium px-4 py-2 rounded-full border border-beige-dark transition-colors"
                >
                  Terms of Service
                </a>
              </div>
            </section>

            {/* Danger Zone */}
            <section className="bg-parchment rounded-2xl shadow-xl shadow-maroon/5 border border-red-200/90 p-6 sm:p-8">
              <span className="font-mono text-[10px] tracking-widest uppercase text-red-600 font-bold">
                Danger zone
              </span>
              <h2 className="font-serif text-xl font-bold text-maroon-dark mt-1">
                Delete account
              </h2>
              <p className="text-sm text-stone-600 leading-relaxed mt-2">
                Permanently remove your account along with all of your travel journals, pages, and uploaded photos and videos. This cannot be undone.
              </p>
              <div className="mt-4">
                <button
                  type="button"
                  onClick={openDeleteModal}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-red-700 bg-red-50 hover:bg-red-600 hover:text-white border border-red-200 hover:border-red-600 transition-colors cursor-pointer"
                >
                  <DeleteIcon size={15} weight="bold" />
                  <span>Delete account</span>
                </button>
              </div>
            </section>
          </div>
        )}
      </main>

      {showDeleteModal && (
        <Modal title="Delete account" onClose={closeDeleteModal} className="max-w-md">
          <div className="space-y-4 font-sans">
            <p className="text-sm text-stone-700 leading-relaxed">
              This will permanently delete your account, all of your journals, and all uploaded photos and videos.{' '}
              <span className="font-semibold text-stone-900">This action cannot be undone.</span>
            </p>

            {deleteError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2 shadow-2xs">
                <WarningIcon size={16} weight="bold" className="shrink-0" />
                <span>{deleteError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={isDeleting}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-stone-600 hover:text-stone-900 hover:bg-beige-medium/70 border border-beige-dark transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-red-600 hover:bg-red-700 shadow-xs transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isDeleting ? 'Deleting...' : 'Delete account'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
