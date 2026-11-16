import client from './client'

/**
 * Media uploads go straight from the browser to Supabase Storage:
 *   1. ask the backend for a signed upload URL
 *   2. PUT the file to that URL (with progress)
 *   3. register the uploaded file with the backend (creates a MediaAsset row)
 */

/** POST /media/upload-url — kind: 'image' | 'video' | 'thumbnail' */
export async function requestUploadUrl({ kind, file }) {
  const { data } = await client.post('/media/upload-url', {
    kind,
    mime_type: file.type,
    file_size: file.size,
  })
  return data // { upload_url, storage_path, public_url }
}

/** PUTs a file to a signed upload URL. XHR (not fetch) so we get upload progress. */
export function putToSignedUrl(uploadUrl, file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', uploadUrl)
    xhr.setRequestHeader('Content-Type', file.type)
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(e.loaded / e.total)
    }
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (${xhr.status})`))
    xhr.onerror = () => reject(new Error('Upload failed: network error'))
    xhr.send(file)
  })
}

/** Uploads one file and returns its storage path + public URL. */
export async function uploadFile({ kind, file, onProgress }) {
  const { upload_url, storage_path, public_url } = await requestUploadUrl({ kind, file })
  await putToSignedUrl(upload_url, file, onProgress)
  return { storagePath: storage_path, publicUrl: public_url }
}

/** POST /media — record an uploaded image/video */
export async function registerMedia(payload) {
  const { data } = await client.post('/media', payload)
  return data
}

/** GET /media — the user's uploads (optionally for one journal / kind) */
export async function listMedia({ journalId, kind } = {}) {
  const { data } = await client.get('/media', { params: { journal_id: journalId, kind } })
  return data
}

/** PUT /media/{id}/thumbnail — set a video's poster image */
export async function setVideoThumbnail(mediaId, thumbnailPath) {
  const { data } = await client.put(`/media/${mediaId}/thumbnail`, { thumbnail_path: thumbnailPath })
  return data
}

/** DELETE /media/{id} */
export async function deleteMedia(mediaId) {
  await client.delete(`/media/${mediaId}`)
}
