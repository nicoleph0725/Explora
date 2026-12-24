import { useState } from 'react'
import scrapbookCover from './assets/scrapbook_cover.jpg'
import { getErrorMessage, loginUser, requestPasswordReset, signUpUser, TOKEN_KEY, USER_NAME_KEY } from './api'
import FormField from './ui/FormField'
import { CheckIcon, WarningIcon } from './ui/icons'

export default function LoginPage({ onLogin, onViewDemo, initialMode = 'signup' }) {
  const [mode, setMode] = useState(initialMode) // 'signup' | 'signin' | 'forgot'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [resetSent, setResetSent] = useState(false)

  const isSignUp = mode === 'signup'
  const isForgot = mode === 'forgot'

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setError('')
    setResetSent(false)
  }

  const toggleMode = () => {
    switchMode(isSignUp ? 'signin' : 'signup')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (isForgot) {
        await requestPasswordReset(email)
        setResetSent(true)
        return
      }

      let data
      if (isSignUp) {
        data = await signUpUser(name, email, password)
        if (name) {
          localStorage.setItem(USER_NAME_KEY, name)
        }
      } else {
        data = await loginUser(email, password)
      }

      if (data?.access_token) {
        localStorage.setItem(TOKEN_KEY, data.access_token)
        if (onLogin) {
          onLogin()
        }
      }
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          isForgot
            ? 'Could not send reset link. Please try again.'
            : 'Authentication failed. Make sure your backend server is running.'
        )
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-dvh bg-beige-light flex flex-col justify-between relative overflow-hidden font-sans select-none">
      
      {/* Scrapbook Background Elements (Tape, Stamps, Paper Textures) */}
      <div className="absolute top-10 -left-20 w-80 h-80 rounded-full bg-terracotta/10 blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-10 -right-20 w-96 h-96 rounded-full bg-sage/15 blur-3xl pointer-events-none"></div>
      
      {/* Top Header / Brand Bar */}
      <header className="sticky top-0 z-50 w-full bg-beige-light/80 backdrop-blur-md border-b border-beige-dark/50 shadow-sm">
        <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between relative">
          <div className="flex items-center gap-3">
            <div className="relative">
              <span className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-maroon">Explora</span>
              {/* Hand-drawn style underline accent */}
              <svg className="absolute -bottom-2 left-0 w-full h-2 text-terracotta" viewBox="0 0 100 10" preserveAspectRatio="none">
                <path d="M0 5 Q 25 0, 50 5 T 100 5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
              </svg>
            </div>
            <span className="font-mono text-[10px] tracking-widest text-stamp-blue border border-stamp-blue/40 px-2 py-0.5 rounded rotate-[-4deg] bg-parchment shadow-xs translate-y-3 z-10">
              JOURNAL NO. 01
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-stone-500 font-mono hidden sm:inline">
              {isSignUp ? 'Already have an account?' : 'Need an account?'}
            </span>
            <button
              onClick={toggleMode}
              className="text-xs sm:text-sm font-bold text-maroon hover:text-maroon-dark bg-parchment hover:bg-beige-medium px-4 py-2 rounded-full border border-beige-dark/80 shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer flex items-center gap-1.5"
            >
              <span>{isSignUp ? 'Sign In' : 'Create Account'}</span>
              <span className="font-mono text-terracotta">→</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl mx-auto px-6 py-4 lg:py-2 flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-12 z-10 w-full">
        
        {/* Left Side: Scrapbook Collage & Brand Story */}
        <div className="lg:w-1/2 text-center lg:text-left relative">

          <h1 className="font-serif text-2xl sm:text-3xl xl:text-4xl font-bold text-maroon-dark tracking-tight leading-tight mb-3">
            Document your travels in your own <br className="hidden sm:inline" />
            <span className="font-handwriting text-3xl sm:text-4xl text-terracotta font-normal tracking-wide block sm:inline mt-1">
              digital diary.
            </span>
          </h1>

          <p className="text-stone-600 text-sm max-w-xl mx-auto lg:mx-0 leading-relaxed mb-4 font-sans">
            Pin polaroids, embed video memories, and write notes to make your journeys truly unforgettable
          </p>

          {onViewDemo && (
            <button
              type="button"
              onClick={onViewDemo}
              className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-maroon hover:text-maroon-dark bg-parchment hover:bg-beige-medium px-4 py-2 rounded-full border border-beige-dark/80 shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer"
            >
              <span>Peek inside a demo journal</span>
              <span className="font-mono text-terracotta">→</span>
            </button>
          )}

          {/* Scrapbook Visual Feature Card (Hero Collage Preview) */}
          <div className="relative max-w-sm mx-auto lg:mx-0 mt-2">
            
            {/* Washi Tape Top Left */}
            <div className="absolute -top-3 left-6 w-24 h-6 washi-tape z-20 rotate-[-5deg]"></div>
            {/* Washi Tape Top Right */}
            <div className="absolute -top-3 right-6 w-24 h-6 washi-tape z-20 rotate-[4deg]"></div>

            {/* Scrapbook Image Card */}
            <div className="polaroid-card bg-parchment p-3 rounded-md shadow-xl border border-beige-dark transform rotate-[-1.5deg] hover:rotate-0 transition-transform duration-300">
              <div className="relative rounded overflow-hidden aspect-4/3 bg-stone-100">
                <img 
                  src={scrapbookCover} 
                  alt="Scrapbook Journal Flatlay" 
                  decoding="async"
                  className="w-full h-full object-cover"
                />
                
                {/* Floating Polaroid Pin Badge */}
                <div className="absolute bottom-3 right-3 bg-white/90 backdrop-blur-xs px-3 py-1.5 rounded border border-stone-200 shadow-md rotate-[3deg]">
                  <p className="font-handwriting text-base font-bold text-maroon leading-none">Beijing '26</p>
                </div>
              </div>

              {/* Handwritten Scrapbook Note Caption */}
              <div className="pt-3 px-2 flex justify-between items-center">
                <p className="font-handwriting text-lg text-stone-700 font-semibold">
                  "Every destination has a story waiting to be told..."
                </p>
                <div className="passport-stamp text-[9px] w-12 h-12 p-0 leading-none shrink-0 ml-2">
                  <span>BEIJING</span>
                  <span className="font-sans text-[7px]">PASSED</span>
                </div>
              </div>
            </div>

            {/* Sticky Note Accent behind */}
            <div className="absolute -bottom-5 -right-4 bg-amber-100/90 text-stone-800 p-3 rounded shadow-md border border-amber-200/80 rotate-[6deg] max-w-[170px] hidden sm:block">
              <div className="w-8 h-3 washi-tape absolute -top-1.5 left-1/2 -translate-x-1/2 rotate-[-2deg]"></div>
              <p className="font-handwriting text-sm text-stone-700 leading-tight">
                Add photos, text, stamps and more anywhere!
              </p>
            </div>
          </div>

        </div>

        {/* Right Side: Auth Scrapbook Envelope Card */}
        <div className="w-full lg:w-[420px] relative">
          
          {/* Top Stamp Decorative Stamp */}
          <div className="absolute -top-6 -right-3 z-30 passport-stamp w-16 h-16 p-0 leading-tight bg-parchment border-terracotta text-terracotta rotate-[12deg] shadow-xs">
            <span className="text-[9px] font-bold">{isForgot ? 'RESET' : 'ENTRY'}</span>
            <span className="text-[7px] font-sans mt-0.5">{isForgot ? 'LINK' : 'PERMIT'}</span>
          </div>

          {/* Washi Tape holding the login card */}
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-32 h-6 washi-tape z-30 rotate-[-1deg]"></div>

          <div className="bg-parchment rounded-2xl shadow-2xl shadow-maroon/10 border-2 border-beige-dark/90 p-6 sm:p-7 relative">
            
            {/* Header */}
            <div className="text-center mb-5">
              <span className="font-mono text-[10px] tracking-widest uppercase text-terracotta font-bold">
                {isSignUp ? 'New Explorer Registration' : isForgot ? 'Password Recovery' : 'Explorer Sign In'}
              </span>
              <h2 className="font-serif text-3xl font-bold text-maroon-dark mt-1">
                {isSignUp ? 'Create Your Account' : isForgot ? 'Reset your password' : 'Welcome Back'}
              </h2>
              <p className="text-xs text-stone-500 font-sans mt-1.5 leading-relaxed">
                {isSignUp
                  ? 'Sign up to create and save your private travel scrapbooks'
                  : isForgot
                    ? "Enter your account email and we'll send you a link to set a new password."
                    : 'Enter your credentials to access your private scrapbooks'}
              </p>
            </div>

            {/* Form or Reset Confirmation */}
            {isForgot && resetSent ? (
              <div
                role="status"
                className="p-5 rounded-xl bg-sage-light/85 border border-sage/30 text-center space-y-2.5 shadow-xs font-sans"
              >
                <div className="w-10 h-10 rounded-full bg-parchment border border-sage/30 text-sage flex items-center justify-center mx-auto shadow-2xs">
                  <CheckIcon size={18} weight="bold" />
                </div>
                <p className="font-mono text-[10px] tracking-widest uppercase text-sage font-bold">
                  Reset link sent
                </p>
                <p className="text-xs text-stone-700 leading-relaxed">
                  We&apos;ve sent a reset link to your email. It expires in 30 minutes. Check your spam folder too.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 font-sans">
                {error && (
                  <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2 shadow-xs">
                    <WarningIcon size={16} weight="bold" className="shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {isSignUp && (
                  <FormField
                    required
                    label="Full Name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Nicole Pham"
                  />
                )}

                <FormField
                  required
                  label="Email Address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="explorer@explora.com"
                />

                {!isForgot && (
                  <div>
                    <FormField
                      required
                      label="Password"
                      type="password"
                      minLength={isSignUp ? 8 : undefined}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                    />
                    {mode === 'signin' && (
                      <div className="mt-1.5 text-right">
                        <button
                          type="button"
                          onClick={() => switchMode('forgot')}
                          className="text-xs font-bold text-terracotta hover:text-terracotta-dark underline cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 py-3.5 px-6 rounded-xl bg-maroon hover:bg-maroon-dark text-white font-bold text-sm shadow-md hover:shadow-lg transform hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer border border-maroon-dark disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span className="font-serif tracking-wide">
                    {loading
                      ? isForgot
                        ? 'Sending...'
                        : 'Processing...'
                      : isSignUp
                        ? 'Create Account & Open Dashboard'
                        : isForgot
                          ? 'Send reset link'
                          : 'Open My Scrapbooks'}
                  </span>
                  <span className="font-mono text-gold font-bold">→</span>
                </button>

                {isSignUp && (
                  <p className="text-[11px] text-stone-500 text-center leading-relaxed pt-1">
                    By creating an account you agree to our{' '}
                    <a href="#terms" className="underline hover:text-maroon transition-colors">
                      Terms
                    </a>{' '}
                    and{' '}
                    <a href="#privacy" className="underline hover:text-maroon transition-colors">
                      Privacy Policy
                    </a>
                    .
                  </p>
                )}
              </form>
            )}

            {/* Toggle Sign Up / Sign In / Back to Sign In */}
            <div className="mt-5 pt-4 border-t border-dashed border-beige-dark text-center">
              {isForgot ? (
                <p className="text-xs text-stone-500">
                  {resetSent ? 'Ready to continue?' : 'Remembered your password?'}{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="font-bold text-terracotta hover:text-terracotta-dark underline cursor-pointer ml-1"
                  >
                    Back to sign in
                  </button>
                </p>
              ) : (
                <p className="text-xs text-stone-500">
                  {isSignUp ? 'Already registered?' : 'First time journaling?'}{' '}
                  <button
                    type="button"
                    onClick={toggleMode}
                    className="font-bold text-terracotta hover:text-terracotta-dark underline cursor-pointer ml-1"
                  >
                    {isSignUp ? 'Sign In to Existing Account' : 'Create a Free Account'}
                  </button>
                </p>
              )}
            </div>

          </div>
        </div>

      </main>

      {/* Footer */}
      <footer className="w-full max-w-6xl mx-auto px-6 py-3 border-t border-beige-dark/50 text-center text-xs text-stone-500 z-10 flex flex-col sm:flex-row justify-between items-center gap-2">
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
