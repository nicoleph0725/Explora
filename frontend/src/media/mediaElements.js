/** Builds canvas elements from uploaded MediaAssets (see GET/POST /media). */

const randomTilt = (range) => Math.floor(Math.random() * (range * 2 + 1)) - range

const VIDEO_WIDTH = 300
const VIDEO_CHROME = { horizontal: 16, vertical: 52 } // film-frame padding + caption row

export function elementFromAsset(asset, caption = '') {
  if (asset.file_type === 'video') {
    const aspect = asset.width && asset.height ? asset.height / asset.width : 9 / 16
    const mediaHeight = (VIDEO_WIDTH - VIDEO_CHROME.horizontal) * Math.min(aspect, 1.4)
    return {
      type: 'video',
      mediaId: asset.id,
      videoUrl: asset.file_url,
      posterUrl: asset.thumbnail_url,
      caption,
      width: VIDEO_WIDTH,
      height: Math.round(mediaHeight + VIDEO_CHROME.vertical),
      fontFamily: 'Caveat',
      rotation: randomTilt(3),
    }
  }

  return {
    type: 'polaroid',
    mediaId: asset.id,
    imageUrl: asset.file_url,
    caption,
    width: 260,
    fontFamily: 'Caveat',
    rotation: randomTilt(4),
  }
}

/** The image that represents an element as a journal cover (photo, or a video's poster). */
export function getCoverImageUrl(el) {
  if (el?.type === 'polaroid') return el.imageUrl
  if (el?.type === 'video') return el.posterUrl
  return null
}
