import { useRef, useState } from 'react'
import { getErrorMessage, setVideoThumbnail, uploadFile } from '../api'
import Modal from '../ui/Modal'
import { SpinnerIcon, UploadIcon } from '../ui/icons'
import { ACCEPTED_IMAGE_TYPES, captureFrame, validateMediaFile } from './mediaFiles'

/**
 * Lets the user pick a video's thumbnail: scrub to any frame and capture it,
 * or upload a custom image. Saves it as the MediaAsset's thumbnail and calls
 * onSaved(thumbnailUrl) so the canvas element can update its poster.
 */
export default function VideoThumbnailPicker({ element, onSaved, onClose }) {
  const videoRef = useRef(null)
  const fileInputRef = useRef(null)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const save = async (imageFile) => {
    setSaving(true)
    setError(null)
    try {
      const { storagePath } = await uploadFile({ kind: 'thumbnail', file: imageFile })
      const asset = await setVideoThumbnail(element.mediaId, storagePath)
      onSaved(asset.thumbnail_url)
      onClose()
    } catch (err) {
      setError(getErrorMessage(err, err.message || 'Could not save the thumbnail.'))
      setSaving(false)
    }
  }

  const useCurrentFrame = async () => {
    try {
      await save(await captureFrame(videoRef.current))
    } catch (err) {
      setError(err.message)
    }
  }

  const useUploadedImage = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const invalid = validateMediaFile(file)
    if (invalid) setError(invalid)
    else save(file)
  }

  return (
    <Modal title="Choose a thumbnail" onClose={onClose} className="max-w-2xl">
      <div className="space-y-4">
        <div className="rounded-lg overflow-hidden bg-stone-900 aspect-video">
          <video
            ref={videoRef}
            src={element.videoUrl}
            poster={element.posterUrl}
            crossOrigin="anonymous"
            preload="auto"
            muted
            playsInline
            className="w-full h-full object-contain"
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          />
        </div>

        <label className="block">
          <span className="text-[11px] font-mono uppercase tracking-wider text-stone-500">
            Scrub to a frame · {time.toFixed(1)}s
          </span>
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.05}
            value={time}
            disabled={!duration || saving}
            onChange={(e) => {
              const t = Number(e.target.value)
              setTime(t)
              if (videoRef.current) videoRef.current.currentTime = t
            }}
            className="w-full accent-maroon cursor-pointer"
          />
        </label>

        {error && <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">{error}</p>}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            disabled={saving}
            onClick={() => fileInputRef.current?.click()}
            className="h-9 px-3 rounded-lg border border-beige-dark bg-white hover:bg-beige-medium text-xs font-semibold text-stone-700 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <UploadIcon size={15} />
            Upload an image instead
          </button>
          <input ref={fileInputRef} type="file" accept={ACCEPTED_IMAGE_TYPES.join(',')} onChange={useUploadedImage} className="hidden" />

          <button
            type="button"
            disabled={saving || !duration}
            onClick={useCurrentFrame}
            className="h-9 px-4 rounded-lg bg-maroon hover:bg-maroon-dark text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {saving && <SpinnerIcon size={15} className="animate-spin" />}
            Use this frame
          </button>
        </div>
      </div>
    </Modal>
  )
}
