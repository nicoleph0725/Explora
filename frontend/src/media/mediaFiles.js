/** Browser-side helpers for reading media metadata and capturing video frames. */

export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const ACCEPTED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']
export const ACCEPTED_MEDIA = [...ACCEPTED_IMAGE_TYPES, ...ACCEPTED_VIDEO_TYPES].join(',')

export const MAX_IMAGE_MB = 15
export const MAX_VIDEO_MB = 50

const MAX_IMAGE_DIMENSION = 2000
const IMAGE_QUALITY = 0.85
const COMPRESS_OUTPUT = {
  'image/jpeg': { type: 'image/jpeg', ext: '.jpg' },
  'image/webp': { type: 'image/webp', ext: '.webp' },
  'image/png': { type: 'image/webp', ext: '.webp' },
}

/** 'image' | 'video' | null (unsupported) */
export function getMediaKind(file) {
  if (ACCEPTED_IMAGE_TYPES.includes(file.type)) return 'image'
  if (ACCEPTED_VIDEO_TYPES.includes(file.type)) return 'video'
  return null
}

/** Returns an error message, or null if the file can be uploaded. */
export function validateMediaFile(file) {
  const kind = getMediaKind(file)
  if (!kind) return `${file.name}: only JPG, PNG, WebP, GIF, MP4, WebM and MOV files are supported.`
  const maxMb = kind === 'image' ? MAX_IMAGE_MB : MAX_VIDEO_MB
  if (file.size > maxMb * 1024 * 1024) return `${file.name} is too large (max ${maxMb} MB).`
  return null
}

export function fileNameWithoutExtension(file) {
  return file.name.replace(/\.[^/.]+$/, '')
}

/**
 * Scales down (max 2000px on the longest side) and re-encodes JPEG, WebP, and PNG
 * images (PNG -> WebP to keep transparency) before upload. Skips GIFs and unsupported
 * types, and falls back to the original file on any failure or if compression does not
 * shrink an already-small image.
 */
export async function compressImage(file) {
  const output = file && COMPRESS_OUTPUT[file.type]
  if (!output || typeof createImageBitmap !== 'function') return file

  let bitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const longest = Math.max(bitmap.width, bitmap.height)
    if (!longest || !bitmap.width || !bitmap.height) return file

    const needsResize = longest > MAX_IMAGE_DIMENSION
    const scale = needsResize ? MAX_IMAGE_DIMENSION / longest : 1
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return file

    ctx.drawImage(bitmap, 0, 0, width, height)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, output.type, IMAGE_QUALITY))
    if (!blob || (blob.type && blob.type !== output.type)) return file
    if (!needsResize && blob.size >= file.size) return file

    const baseName = fileNameWithoutExtension(file) || 'image'
    return new File([blob], `${baseName}${output.ext}`, {
      type: output.type,
      lastModified: file.lastModified,
    })
  } catch {
    return file
  } finally {
    bitmap?.close?.()
  }
}

export function readImageSize(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight })
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      resolve({ width: null, height: null })
      URL.revokeObjectURL(url)
    }
    img.src = url
  })
}

/** Loads a video element for a local File or a remote URL and waits for its metadata. */
function loadVideo(source) {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video')
    video.preload = 'auto'
    video.muted = true
    video.playsInline = true
    if (typeof source === 'string') {
      video.crossOrigin = 'anonymous' // Supabase public URLs send CORS headers, so frames can be read
      video.src = source
    } else {
      video.src = URL.createObjectURL(source)
    }
    video.onloadedmetadata = () => resolve(video)
    video.onerror = () => reject(new Error('This video could not be read by the browser.'))
  })
}

function releaseVideo(video) {
  if (video.src.startsWith('blob:')) URL.revokeObjectURL(video.src)
  video.removeAttribute('src')
  video.load()
}

function seekVideo(video, time) {
  return new Promise((resolve) => {
    const target = Math.min(Math.max(0, time), Math.max(0, (video.duration || 0) - 0.05))
    if (Math.abs(video.currentTime - target) < 0.01 && video.readyState >= 2) {
      resolve()
      return
    }
    video.addEventListener('seeked', () => resolve(), { once: true })
    video.currentTime = target
  })
}

/** Draws the video's current frame into a JPEG file (max 1280px wide). */
export function captureFrame(video, name = 'thumbnail.jpg') {
  const scale = Math.min(1, 1280 / (video.videoWidth || 1280))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round((video.videoWidth || 1280) * scale)
  canvas.height = Math.round((video.videoHeight || 720) * scale)
  canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(new File([blob], name, { type: 'image/jpeg' })) : reject(new Error('Could not capture frame'))),
      'image/jpeg',
      0.85
    )
  })
}

/** Width/height/duration plus a default poster frame (about 1s in, or 10% for short clips). */
export async function readVideoDetails(file) {
  const video = await loadVideo(file)
  try {
    await seekVideo(video, Math.min(1, (video.duration || 0) * 0.1))
    const poster = await captureFrame(video)
    return {
      width: video.videoWidth || null,
      height: video.videoHeight || null,
      duration: Number.isFinite(video.duration) ? video.duration : null,
      poster,
    }
  } finally {
    releaseVideo(video)
  }
}
