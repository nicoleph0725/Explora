import { useEffect, useRef, useState } from 'react'
import { getErrorMessage } from './api'
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_MB } from './media/mediaFiles'
import CoverPlaceholder from './ui/CoverPlaceholder'
import FormField from './ui/FormField'
import Modal from './ui/Modal'
import { DeleteIcon, SpinnerIcon, UploadIcon, WarningIcon } from './ui/icons'

// Keep in sync with the limits in backend/journals.py
const MAX_TITLE = 120
const MAX_DESTINATION = 120
const MAX_DESCRIPTION = 600

function validateCover(file) {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return 'The cover must be a JPG, PNG, WebP or GIF image.'
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) return `The cover image is too large (max ${MAX_IMAGE_MB} MB).`
  return null
}

/** Preview of the chosen (or current) cover, with buttons to change or remove it */
function CoverPicker({ previewUrl, onPick, onRemove, disabled }) {
  const inputRef = useRef(null)
  return (
    <div>
      <span className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1 font-mono">
        Cover Image
      </span>
      <div className="flex items-center gap-3">
        <div className="w-28 aspect-4/3 rounded-lg overflow-hidden border border-beige-dark bg-stone-100 shrink-0 shadow-2xs">
          {previewUrl ? (
            <img src={previewUrl} alt="Cover preview" className="w-full h-full object-cover" />
          ) : (
            <CoverPlaceholder compact />
          )}
        </div>
        <div className="flex flex-col items-start gap-1.5">
          <button
            type="button"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            className="h-8 px-3 rounded-lg border border-beige-dark bg-white hover:bg-beige-medium text-xs font-semibold text-stone-700 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <UploadIcon size={14} />
            {previewUrl ? 'Change image' : 'Upload image'}
          </button>
          {previewUrl && (
            <button
              type="button"
              disabled={disabled}
              onClick={onRemove}
              className="text-[11px] font-semibold text-stone-500 hover:text-red-700 flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <DeleteIcon size={12} />
              Remove
            </button>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES.join(',')}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) onPick(file)
          }}
        />
      </div>
    </div>
  )
}

/**
 * Dialog for a journal's name, destination, description and cover.
 *
 * mode 'create': shown when making a new journal, with a "Skip" button.
 * mode 'edit':   prefilled from `journal`.
 *
 * `onSubmit(values)` and `onSkip()` return promises; the dialog shows a
 * saving state and any error, and the parent closes it on success.
 */
export default function JournalDetailsModal({ mode, journal, onSubmit, onSkip, onClose }) {
  const isCreate = mode === 'create'
  const [title, setTitle] = useState(isCreate ? '' : journal?.title || '')
  const [destination, setDestination] = useState(journal?.destination || '')
  const [description, setDescription] = useState(journal?.description || '')
  const [cover, setCover] = useState(null) // a newly picked image: { file, previewUrl }
  const [removeCover, setRemoveCover] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  // Release the preview's object URL when it's replaced, and when the dialog closes
  const previewUrlRef = useRef(null)
  const replaceCover = (next) => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    previewUrlRef.current = next?.previewUrl ?? null
    setCover(next)
  }
  useEffect(() => () => previewUrlRef.current && URL.revokeObjectURL(previewUrlRef.current), [])

  const previewUrl = cover?.previewUrl || (removeCover ? null : journal?.cover_image_url || null)

  const run = async (action) => {
    setSaving(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(getErrorMessage(err, err?.message || 'Could not save the journal details.'))
      setSaving(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    run(() => onSubmit({ title, destination, description, coverFile: cover?.file ?? null, removeCover }))
  }

  const pickCover = (file) => {
    const invalid = validateCover(file)
    if (invalid) return setError(invalid)
    setError(null)
    replaceCover({ file, previewUrl: URL.createObjectURL(file) })
    setRemoveCover(false)
  }

  const clearCover = () => {
    replaceCover(null)
    setRemoveCover(true)
  }

  return (
    <Modal title={isCreate ? 'Start a New Journal' : 'Journal Details'} onClose={saving ? () => {} : onClose}>
      <form onSubmit={handleSubmit} className="space-y-4 font-sans">
        {isCreate && (
          <p className="font-handwriting text-lg text-stone-600 -mt-1 leading-snug">
            Give your journal a name and a cover. You can change these any time.
          </p>
        )}

        <FormField
          label="Journal Name"
          value={title}
          maxLength={MAX_TITLE}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Autumn in Kyoto"
          autoFocus
        />
        <FormField
          label="Destination"
          value={destination}
          maxLength={MAX_DESTINATION}
          onChange={(e) => setDestination(e.target.value)}
          placeholder="e.g. Kyoto, Japan"
        />
        <FormField
          label="Description"
          multiline
          rows={4}
          value={description}
          maxLength={MAX_DESCRIPTION}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What was this trip about?"
          hint={`${description.length}/${MAX_DESCRIPTION}`}
        />
        <CoverPicker previewUrl={previewUrl} onPick={pickCover} onRemove={clearCover} disabled={saving} />

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
            <WarningIcon size={16} weight="bold" className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-dashed border-beige-dark">
          {isCreate && (
            <button
              type="button"
              disabled={saving}
              onClick={() => run(onSkip)}
              className="h-10 px-4 rounded-full text-xs font-bold text-stone-500 hover:text-maroon hover:bg-beige-medium cursor-pointer disabled:opacity-50"
            >
              Skip
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="h-10 px-6 rounded-full bg-maroon hover:bg-maroon-dark text-white font-bold text-xs shadow-md transition flex items-center gap-2 cursor-pointer border border-maroon-dark disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {saving && <SpinnerIcon size={14} className="animate-spin" />}
            <span className="font-serif tracking-wide">
              {saving ? 'Saving…' : isCreate ? 'Create Journal' : 'Save Changes'}
            </span>
          </button>
        </div>
      </form>
    </Modal>
  )
}
