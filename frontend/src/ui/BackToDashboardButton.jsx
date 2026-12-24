import { BackIcon } from './icons'

/** Pill-shaped "back to dashboard" link, styled like the Back button on the legal pages. */
export default function BackToDashboardButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-maroon hover:text-maroon-dark bg-parchment hover:bg-beige-medium px-3.5 py-1.5 rounded-full border border-beige-dark/80 shadow-2xs transition-colors cursor-pointer"
    >
      <BackIcon size={15} weight="bold" />
      <span>Back to dashboard</span>
    </button>
  )
}
