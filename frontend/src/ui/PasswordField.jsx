import { useId, useState } from 'react'
import { CONTROL, LABEL } from './FormField'
import { EyeIcon, EyeSlashIcon } from './icons'

/** Password input styled like FormField, with a show/hide toggle. */
export default function PasswordField({ label, hint, id, ...inputProps }) {
  const [visible, setVisible] = useState(false)
  const generatedId = useId()
  const inputId = id || generatedId

  return (
    <div className="block">
      <label htmlFor={inputId} className={LABEL}>
        {label}
      </label>
      <div className="relative">
        <input
          {...inputProps}
          id={inputId}
          type={visible ? 'text' : 'password'}
          className={`${CONTROL} pr-24`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          title={visible ? 'Hide password' : 'Show password'}
          className={`absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono uppercase tracking-wider font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta/40 ${
            visible
              ? 'bg-beige-medium text-maroon'
              : 'text-stone-500 hover:text-maroon hover:bg-beige-light'
          }`}
        >
          {visible ? <EyeSlashIcon size={16} weight="bold" /> : <EyeIcon size={16} weight="bold" />}
          <span aria-hidden="true">{visible ? 'Hide' : 'Show'}</span>
        </button>
      </div>
      {hint && <span className="block text-[11px] font-mono text-stone-500 mt-1.5">{hint}</span>}
    </div>
  )
}
