import { USER_NAME_KEY } from './api'
import { UserIcon } from './ui/icons'

const NAV_LINKS = [
  { id: 'about', label: 'About' },
  { id: 'profile', label: 'Profile' },
]

export default function Navbar({ onLogout, user, userName, currentView = 'home', onNavigate }) {
  const nameToDisplay = user?.full_name || userName || localStorage.getItem(USER_NAME_KEY)

  return (
    <header className="sticky top-0 z-50 w-full bg-beige-light/80 backdrop-blur-md border-b border-beige-dark/50 shadow-sm">
      <nav className="max-w-6xl mx-auto flex items-center justify-between gap-2 h-16 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate?.('home')}
          className="flex items-center gap-2 cursor-pointer group shrink-0"
          aria-label="Explora home"
        >
          <span className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-maroon group-hover:text-maroon-dark transition-colors duration-200">
            Explora
          </span>
          <span className="w-2 h-2 rounded-full bg-gold animate-pulse"></span>
        </button>

        <ul className="flex items-center gap-1 sm:gap-2">
          {NAV_LINKS.map(({ id, label }) => {
            const isActive = currentView === id
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => onNavigate?.(id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`nav-item rounded-md text-xs sm:text-base px-2 sm:px-3 py-1.5 sm:py-2 whitespace-nowrap ${
                    isActive
                      ? 'bg-beige-medium text-maroon-dark'
                      : 'hover:bg-beige-medium/50'
                  }`}
                >
                  {label}
                </button>
              </li>
            )
          })}

          {nameToDisplay && (
            <li className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-parchment border border-beige-dark text-xs font-mono text-maroon-dark font-semibold shadow-2xs max-w-[180px]">
              <UserIcon size={13} weight="duotone" className="text-maroon shrink-0" />
              <span className="truncate">{nameToDisplay}</span>
            </li>
          )}

          {onLogout && (
            <li>
              <button
                type="button"
                onClick={onLogout}
                className="text-xs font-semibold text-stone-500 hover:text-maroon px-2.5 sm:px-3 py-1.5 rounded-lg border border-beige-dark/60 hover:bg-beige-medium/60 transition-all cursor-pointer whitespace-nowrap"
              >
                Sign Out
              </button>
            </li>
          )}
        </ul>
      </nav>
    </header>
  )
}