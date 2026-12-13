/** Small uppercase heading above each group of items in a sidebar panel */
export default function SectionLabel({ children, className = '' }) {
  return (
    <div className={`text-[11px] font-mono text-stone-500 uppercase tracking-wider ${className}`}>{children}</div>
  )
}
