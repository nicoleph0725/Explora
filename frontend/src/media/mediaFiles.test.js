import { describe, it, expect, vi, afterEach } from 'vitest'
import { compressImage } from './mediaFiles'

function makeFile(name, type, size = 1024) {
  return new File([new Uint8Array(size)], name, { type })
}

describe('compressImage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('returns the original file unchanged for GIF, video, and unsupported types', async () => {
    const gif = makeFile('anim.gif', 'image/gif')
    const video = makeFile('clip.mp4', 'video/mp4')
    const pdf = makeFile('doc.pdf', 'application/pdf')

    expect(await compressImage(gif)).toBe(gif)
    expect(await compressImage(video)).toBe(video)
    expect(await compressImage(pdf)).toBe(pdf)
  })

  it('returns the original file when createImageBitmap fails', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('decode failed')))
    const photo = makeFile('broken.jpg', 'image/jpeg', 2048)

    expect(await compressImage(photo)).toBe(photo)
  })

  it('resizes large PNGs to max 2000px and outputs WebP with updated extension', async () => {
    const close = vi.fn()
    const drawImage = vi.fn()
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 4000, height: 3000, close }))
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage })
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((cb, type) => {
      cb(new Blob([new Uint8Array(500)], { type }))
    })

    const png = makeFile('trip.photo.PNG', 'image/png', 4000)
    const result = await compressImage(png)

    expect(result).not.toBe(png)
    expect(result.name).toBe('trip.photo.webp')
    expect(result.type).toBe('image/webp')
    expect(result.size).toBe(500)
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 2000, 1500)
    expect(close).toHaveBeenCalledOnce()
  })

  it('returns the original file when no resize is needed and result is not smaller', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 800, height: 600, close: vi.fn() }))
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: vi.fn() })
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((cb, type) => {
      cb(new Blob([new Uint8Array(2000)], { type }))
    })

    const smallJpeg = makeFile('small.jpg', 'image/jpeg', 1000)
    expect(await compressImage(smallJpeg)).toBe(smallJpeg)
  })
})
