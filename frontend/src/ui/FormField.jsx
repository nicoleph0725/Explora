export const LABEL = 'block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1 font-mono'
export const CONTROL =
  'w-full px-4 py-3 rounded-xl border border-beige-dark bg-white focus:border-terracotta focus:ring-2 focus:ring-terracotta/20 outline-none transition-all duration-200 text-sm'

/** Labelled text input (or textarea with `multiline`), styled like the login form */
export default function FormField({ label, hint, multiline = false, ...controlProps }) {
  const Control = multiline ? 'textarea' : 'input'
  return (
    <label className="block">
      <span className={LABEL}>{label}</span>
      <Control {...controlProps} className={`${CONTROL} ${multiline ? 'resize-none' : ''}`} />
      {hint && <span className="block text-[10px] font-mono text-stone-500 text-right mt-1">{hint}</span>}
    </label>
  )
}
