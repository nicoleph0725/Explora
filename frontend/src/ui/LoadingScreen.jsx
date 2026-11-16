import { SpinnerIcon } from './icons'

/** Full-screen loading / error state on the workbench background. */
export default function LoadingScreen({ message = 'Opening your journal…', error, onBack }) {
  return (
    <div className="min-h-screen bg-[#23201d] flex flex-col items-center justify-center gap-4 text-beige-medium">
      {error ? (
        <>
          <p className="font-serif text-lg">{error}</p>
          {onBack && (
            <button
              onClick={onBack}
              className="px-4 py-2 rounded-full bg-parchment text-maroon text-sm font-bold hover:bg-beige-medium cursor-pointer"
            >
              Back to journals
            </button>
          )}
        </>
      ) : (
        <>
          <SpinnerIcon size={28} className="animate-spin text-gold" />
          <p className="font-handwriting text-2xl">{message}</p>
        </>
      )}
    </div>
  )
}
