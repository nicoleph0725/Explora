/** Stand-in cover for a journal without a cover image: the Explora wordmark on parchment */
export default function CoverPlaceholder({ compact = false }) {
  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center bg-parchment select-none"
      style={{
        backgroundImage: 'radial-gradient(rgba(114, 47, 55, 0.1) 1.5px, transparent 1.5px)',
        backgroundSize: '18px 18px',
      }}
    >
      <span className={`font-serif font-bold tracking-tight text-maroon ${compact ? 'text-base' : 'text-4xl'}`}>
        Explora
      </span>
      {!compact && (
        <span className="mt-1 font-mono text-[10px] tracking-[0.25em] uppercase text-terracotta">Travel Journal</span>
      )}
    </div>
  )
}
