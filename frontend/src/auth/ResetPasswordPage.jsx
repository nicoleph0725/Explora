import { useEffect, useState } from 'react'
import { checkResetToken, getErrorMessage, resetPassword, TOKEN_KEY } from '../api'
import PasswordField from '../ui/PasswordField'
import { LockIcon, SpinnerIcon, WarningIcon } from '../ui/icons'

const INVALID_LINK_MESSAGE = 'This reset link is invalid or has expired.'

// Same look as the login page's submit button
const PRIMARY_BUTTON =
  'w-full py-3.5 px-6 rounded-xl bg-maroon hover:bg-maroon-dark text-white font-bold text-sm shadow-md hover:shadow-lg transform hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer border border-maroon-dark disabled:opacity-60 disabled:cursor-not-allowed'

function clearHashUrl() {
  window.location.hash = ''
  window.history.replaceState(null, '', window.location.pathname)
}

function ErrorBox({ children }) {
  return (
    <div
      role="alert"
      className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2.5 shadow-xs"
    >
      <WarningIcon size={16} weight="bold" className="shrink-0" />
      <span>{children}</span>
    </div>
  )
}

function CardHeader({ icon: Icon, iconTone = 'maroon', eyebrow, title, subtitle }) {
  return (
    <div className="text-center pb-6 mb-7 border-b border-dashed border-beige-dark">
      {Icon && (
        <div
          className={`w-12 h-12 rounded-full bg-beige-medium border border-beige-dark flex items-center justify-center mx-auto mb-3.5 shadow-2xs ${
            iconTone === 'terracotta' ? 'text-terracotta' : 'text-maroon'
          }`}
        >
          <Icon size={22} weight="duotone" />
        </div>
      )}
      <span className="font-mono text-[11px] tracking-widest uppercase text-terracotta font-bold">
        {eyebrow}
      </span>
      <h1 className="font-serif text-3xl sm:text-[2.5rem] font-bold text-maroon-dark tracking-tight leading-tight mt-2">
        {title}
      </h1>
      {subtitle && (
        <p className="text-sm text-stone-600 leading-relaxed mt-2.5 max-w-md mx-auto">
          {subtitle}
        </p>
      )}
    </div>
  )
}

export default function ResetPasswordPage({ token, onSuccess, onRequestNewLink }) {
  // 'checking' -> 'ready' | 'invalid'
  const [linkState, setLinkState] = useState(token ? 'checking' : 'invalid')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Check the link as soon as the page opens, so a used or expired link says so straight away
  useEffect(() => {
    if (!token) return
    let cancelled = false
    checkResetToken(token)
      .then(() => !cancelled && setLinkState('ready'))
      .catch((err) => {
        if (cancelled) return
        // Only a 400 means the link is bad; for other errors let the user try, and submit will report it
        setLinkState(err?.response?.status === 400 ? 'invalid' : 'ready')
      })
    return () => {
      cancelled = true
    }
  }, [token])

  const handleRequestNewLink = () => {
    clearHashUrl()
    onRequestNewLink?.()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      const data = await resetPassword(token, password)
      if (data?.access_token) {
        localStorage.setItem(TOKEN_KEY, data.access_token)
        clearHashUrl()
        onSuccess?.()
      }
    } catch (err) {
      if (err?.response?.status === 400) {
        setLinkState('invalid')
      } else {
        setError(getErrorMessage(err, 'Could not reset your password. Please try again.'))
      }
    } finally {
      setLoading(false)
    }
  }

  const isInvalid = linkState === 'invalid'

  return (
    <div className="min-h-dvh bg-beige-light flex flex-col justify-between relative overflow-hidden font-sans">
      {/* Scrapbook background glows, matching the login page */}
      <div
        aria-hidden="true"
        className="absolute top-10 -left-20 w-80 h-80 rounded-full bg-terracotta/10 blur-3xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-10 -right-20 w-96 h-96 rounded-full bg-sage/15 blur-3xl pointer-events-none"
      />

      {/* Top Header / Brand Bar */}
      <header className="sticky top-0 z-50 w-full bg-beige-light/80 backdrop-blur-md border-b border-beige-dark/50 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between relative">
          <div className="flex items-center gap-3">
            <div className="relative">
              <span className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-maroon">
                Explora
              </span>
              <svg
                aria-hidden="true"
                className="absolute -bottom-2 left-0 w-full h-2 text-terracotta"
                viewBox="0 0 100 10"
                preserveAspectRatio="none"
              >
                <path
                  d="M0 5 Q 25 0, 50 5 T 100 5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <span className="font-mono text-[10px] tracking-widest text-stamp-blue border border-stamp-blue/40 px-2 py-0.5 rounded rotate-[-4deg] bg-parchment shadow-xs translate-y-3 z-10">
              JOURNAL NO. 01
            </span>
          </div>

          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono text-stone-500">
            <LockIcon size={14} weight="duotone" className="text-terracotta" />
            <span>Account recovery</span>
          </span>
        </div>
      </header>

      {/* Centered Card Area */}
      <main className="flex-1 w-full flex items-center justify-center px-4 sm:px-6 py-10 sm:py-14 relative z-10">
        <div className="w-full max-w-[540px] relative">
          {/* Subtle stacked stationery sheet behind the card */}
          <div
            aria-hidden="true"
            className="hidden sm:block absolute inset-0 rounded-2xl bg-beige-medium/75 border border-beige-dark/80 shadow-md rotate-[-1.25deg] pointer-events-none"
          />

          {/* Washi tape holding the card */}
          <div
            aria-hidden="true"
            className="absolute -top-3 left-1/2 -translate-x-1/2 w-32 h-6 washi-tape z-30 rotate-[-1deg] pointer-events-none"
          />

          {/* Decorative passport stamp */}
          <div
            aria-hidden="true"
            className={`absolute -top-5 -right-2 sm:-top-6 sm:-right-3 z-30 passport-stamp w-16 h-16 p-0 leading-tight bg-parchment shadow-xs pointer-events-none ${
              isInvalid
                ? 'border-stamp-blue/70 text-stamp-blue rotate-[10deg]'
                : 'border-terracotta text-terracotta rotate-[12deg]'
            }`}
          >
            <span className="text-[9px] font-bold">{isInvalid ? 'LINK' : 'EXPLORA'}</span>
            <span className="text-[7px] font-sans mt-0.5">{isInvalid ? 'EXPIRED' : 'ACCESS'}</span>
          </div>

          <div className="relative z-20 bg-parchment rounded-2xl shadow-2xl shadow-maroon/10 border-2 border-beige-dark/90 px-6 py-9 sm:px-12 sm:py-11">
            {linkState === 'checking' && (
              <div className="py-12 flex flex-col items-center justify-center text-center">
                <div className="w-12 h-12 rounded-full bg-beige-medium border border-beige-dark flex items-center justify-center mb-4 shadow-2xs">
                  <SpinnerIcon size={24} className="animate-spin text-terracotta" />
                </div>
                <span className="font-mono text-[10px] tracking-widest uppercase text-terracotta font-bold">
                  Password reset
                </span>
                <p className="font-serif text-2xl font-bold text-maroon-dark mt-2">
                  Checking your link…
                </p>
                <p className="font-handwriting text-xl text-stone-500 mt-1">
                  Just a moment while we verify your reset link
                </p>
              </div>
            )}

            {linkState === 'invalid' && (
              <>
                <CardHeader
                  icon={WarningIcon}
                  iconTone="terracotta"
                  eyebrow="Password reset"
                  title="Link expired"
                  subtitle="Reset links work once and expire after 30 minutes."
                />
                <div className="space-y-5">
                  <ErrorBox>{INVALID_LINK_MESSAGE}</ErrorBox>
                  <button type="button" onClick={handleRequestNewLink} className={PRIMARY_BUTTON}>
                    <span className="font-serif tracking-wide">Request a new link</span>
                    <span className="font-mono text-gold font-bold">→</span>
                  </button>
                </div>
                <div className="mt-7 pt-5 border-t border-dashed border-beige-dark text-center">
                  <p className="font-handwriting text-lg text-stone-500">
                    We&apos;ll send a fresh link to your inbox whenever you&apos;re ready.
                  </p>
                </div>
              </>
            )}

            {linkState === 'ready' && (
              <>
                <CardHeader
                  icon={LockIcon}
                  eyebrow="Password reset"
                  title="Choose a new password"
                  subtitle="Use at least 8 characters. You'll be signed in straight after."
                />
                <form onSubmit={handleSubmit} className="space-y-5">
                  {error && <ErrorBox>{error}</ErrorBox>}

                  <PasswordField
                    required
                    label="New password"
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />

                  <PasswordField
                    required
                    label="Confirm password"
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    placeholder="Re-enter your new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />

                  <button type="submit" disabled={loading} className={`${PRIMARY_BUTTON} mt-2`}>
                    <span className="font-serif tracking-wide">
                      {loading ? 'Saving…' : 'Save new password'}
                    </span>
                    <span className="font-mono text-gold font-bold">→</span>
                  </button>
                </form>
                <div className="mt-7 pt-5 border-t border-dashed border-beige-dark text-center">
                  <p className="font-handwriting text-lg text-stone-500">
                    Your private scrapbooks will be waiting right where you left them.
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-3 border-t border-beige-dark/50 text-center text-xs text-stone-500 z-10 flex flex-col sm:flex-row justify-between items-center gap-2">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <p>© {new Date().getFullYear()} Explora • Digital Travel Scrapbooks</p>
          <div className="flex items-center gap-3">
            <a href="#privacy" className="hover:text-maroon underline-offset-2 hover:underline transition-colors">
              Privacy Policy
            </a>
            <span aria-hidden="true">·</span>
            <a href="#terms" className="hover:text-maroon underline-offset-2 hover:underline transition-colors">
              Terms
            </a>
          </div>
        </div>
        <p className="font-handwriting text-lg text-maroon">Made with ♡ for curious wanderers</p>
      </footer>
    </div>
  )
}
