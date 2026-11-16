import { useEffect } from 'react'
import { CloseIcon } from './icons'

/** Centered parchment dialog with a dimmed backdrop. Closes on Escape or backdrop click. */
export default function Modal({ title, onClose, children, className = '' }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-950/60 backdrop-blur-xs p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative bg-parchment rounded-2xl border-2 border-beige-dark shadow-2xl w-full max-w-lg ${className}`}
      >
        <header className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-dashed border-beige-dark">
          <h2 className="font-serif text-lg font-bold text-maroon-dark">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-stone-500 hover:text-maroon hover:bg-beige-medium cursor-pointer"
            aria-label="Close"
          >
            <CloseIcon size={18} />
          </button>
        </header>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}
