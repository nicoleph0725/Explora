import { useEffect, useRef, useState } from 'react'
import { isUUID, listMedia } from '../../../api'
import { ACCEPTED_MEDIA, MAX_IMAGE_MB, MAX_VIDEO_MB } from '../../../media/mediaFiles'
import { elementFromAsset } from '../../../media/mediaElements'
import { CloseIcon, PlayIcon, SpinnerIcon, UploadIcon } from '../../../ui/icons'
import { SAMPLE_PHOTOS } from '../../scrapbookData'

const SectionLabel = ({ children }) => (
  <div className="text-[11px] font-mono text-stone-500 uppercase tracking-wider pt-1">{children}</div>
)

/**
 * Photos & videos tab: upload new media, re-use this journal's uploads, or add a preset photo.
 * `uploads`/`onUpload`/`onDismissUpload` come from useMediaUpload in the editor.
 */
export default function PhotosPanel({ journalId, addElementToPage, uploads, onUpload, onDismissUpload, libraryVersion }) {
  const fileInputRef = useRef(null)
  const [library, setLibrary] = useState([])

  // Refresh the library when the journal changes or an upload finishes
  useEffect(() => {
    if (!isUUID(journalId)) return
    let cancelled = false
    listMedia({ journalId })
      .then((assets) => !cancelled && setLibrary(assets))
      .catch(() => !cancelled && setLibrary([]))
    return () => {
      cancelled = true
    }
  }, [journalId, libraryVersion])

  return (
    <div className="space-y-3">
      <button
        onClick={() => fileInputRef.current?.click()}
        className="w-full py-2.5 px-3 rounded-lg border-2 border-dashed border-terracotta bg-terracotta/5 hover:bg-terracotta/10 text-terracotta font-semibold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
      >
        <UploadIcon size={16} />
        <span>Upload photos or videos</span>
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_MEDIA}
        multiple
        className="hidden"
        onChange={(e) => {
          onUpload(e.target.files)
          e.target.value = ''
        }}
      />
      <p className="text-[10px] text-stone-500 text-center -mt-1">
        Photos up to {MAX_IMAGE_MB} MB · videos up to {MAX_VIDEO_MB} MB
      </p>

      {uploads.length > 0 && (
        <ul className="space-y-1.5">
          {uploads.map((u) => (
            <li key={u.id} className="rounded-lg border border-beige-dark bg-parchment px-2.5 py-2 text-[11px]">
              {u.error ? (
                <div className="flex items-start gap-2 text-red-700">
                  <span className="flex-1">{u.error}</span>
                  <button onClick={() => onDismissUpload(u.id)} aria-label="Dismiss" className="cursor-pointer">
                    <CloseIcon size={13} />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-1.5 text-stone-600">
                    <SpinnerIcon size={12} className="animate-spin shrink-0" />
                    <span className="truncate">{u.name}</span>
                  </div>
                  <div className="mt-1.5 h-1 rounded-full bg-beige-dark overflow-hidden">
                    <div className="h-full bg-terracotta transition-[width]" style={{ width: `${Math.round(u.progress * 100)}%` }} />
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {library.length > 0 && (
        <>
          <SectionLabel>In this journal</SectionLabel>
          <div className="grid grid-cols-3 gap-1.5">
            {library.map((asset) => (
              <button
                key={asset.id}
                onClick={() => addElementToPage(elementFromAsset(asset))}
                className="relative aspect-square rounded-md overflow-hidden bg-stone-200 border border-beige-dark hover:ring-2 hover:ring-terracotta cursor-pointer"
                title={asset.file_type === 'video' ? 'Add video' : 'Add photo'}
              >
                <img
                  src={asset.file_type === 'video' ? asset.thumbnail_url : asset.file_url}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
                {asset.file_type === 'video' && (
                  <span className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-parchment/90 text-maroon flex items-center justify-center">
                    <PlayIcon size={10} weight="fill" />
                  </span>
                )}
              </button>
            ))}
          </div>
        </>
      )}

      <SectionLabel>Travel Polaroid Presets</SectionLabel>
      <div className="grid grid-cols-2 gap-2.5">
        {SAMPLE_PHOTOS.map((photo) => (
          <button
            key={photo.id}
            onClick={() => addElementToPage({ ...elementFromAsset({ file_type: 'image', file_url: photo.url }), caption: photo.caption })}
            className="bg-white p-2 rounded shadow-sm hover:shadow-md border border-beige-dark cursor-pointer transition-all hover:scale-103 group"
          >
            <div className="aspect-4/3 overflow-hidden rounded-xs bg-stone-100 mb-1.5">
              <img
                src={photo.url}
                alt={photo.name}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <p className="text-[10px] font-handwriting text-stone-700 truncate text-center font-bold">{photo.name}</p>
          </button>
        ))}
      </div>
    </div>
  )
}

