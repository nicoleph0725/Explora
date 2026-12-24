import { useCallback, useRef, useState } from 'react'
import { getErrorMessage, isUUID, registerMedia, uploadFile } from '../api'
import { compressImage, getMediaKind, readImageSize, readVideoDetails, validateMediaFile } from './mediaFiles'

/**
 * Uploads photos/videos straight to storage and registers them as MediaAssets.
 * Videos also get a default poster frame uploaded as their thumbnail.
 *
 * `uploads` drives the progress list in the sidebar; `onUploaded(asset)` is
 * called for each finished file (the editor turns it into a canvas element).
 */
export function useMediaUpload({ journalId, onUploaded }) {
  const [uploads, setUploads] = useState([]) // { id, name, kind, progress, error }
  const nextId = useRef(0)

  const patch = (id, changes) => setUploads((list) => list.map((u) => (u.id === id ? { ...u, ...changes } : u)))
  const dismiss = useCallback((id) => setUploads((list) => list.filter((u) => u.id !== id)), [])

  const uploadOne = useCallback(
    async (file) => {
      const id = ++nextId.current
      const kind = getMediaKind(file)
      setUploads((list) => [...list, { id, name: file.name, kind, progress: 0, error: null }])

      const fileToUpload = kind === 'image' ? await compressImage(file) : file
      const invalid = validateMediaFile(fileToUpload)
      if (invalid) {
        patch(id, { error: invalid })
        return
      }

      try {
        const details = kind === 'video' ? await readVideoDetails(fileToUpload) : await readImageSize(fileToUpload)
        const media = await uploadFile({ kind, file: fileToUpload, onProgress: (progress) => patch(id, { progress }) })
        const poster = details.poster ? await uploadFile({ kind: 'thumbnail', file: details.poster }) : null

        const asset = await registerMedia({
          kind,
          storage_path: media.storagePath,
          journal_id: isUUID(journalId) ? journalId : null,
          width: details.width,
          height: details.height,
          duration_seconds: details.duration ?? null,
          thumbnail_path: poster?.storagePath ?? null,
        })
        dismiss(id)
        onUploaded?.(asset, fileToUpload)
      } catch (err) {
        patch(id, { error: `${file.name}: ${getErrorMessage(err, err.message || 'Upload failed.')}` })
      }
    },
    [journalId, onUploaded, dismiss]
  )

  const upload = useCallback((files) => Promise.all(Array.from(files).map(uploadOne)), [uploadOne])

  return { uploads, upload, dismiss }
}
