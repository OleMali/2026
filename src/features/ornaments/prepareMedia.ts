import { takeTurns } from '@/lib/takeTurns'
import type { Media } from './slots'

const MAX_EDGE = 1400 // Leaves about 1024 for the short side, which is what a ball shows when you zoom in.

const oneOfFew = takeTurns(4)

/** Decodes up front, so a file the browser can't show fails here and not on the tree. */
export async function prepareMedia(file: File): Promise<Media> {
  const id = crypto.randomUUID()
  const addedAt = Date.now()
  if (file.type.startsWith('video/')) {
    await assertPlayable(file)
    return { id, addedAt, kind: 'video', blob: file }
  }
  return { id, addedAt, kind: 'image', blob: await oneOfFew(() => shrinkImage(file)) }
}

async function shrinkImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')!
  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Encoding failed'))), 'image/webp', 0.9),
  )
}

function assertPlayable(file: File): Promise<void> {
  const url = URL.createObjectURL(file)
  const video = document.createElement('video')
  return new Promise<void>((resolve, reject) => {
    video.preload = 'metadata'
    // Audio-only decoding reports a width of 0.
    video.onloadedmetadata = () => (video.videoWidth ? resolve() : reject(new Error('No video track')))
    video.onerror = () => reject(new Error('Unsupported video'))
    video.src = url
  }).finally(() => {
    video.removeAttribute('src')
    URL.revokeObjectURL(url)
  })
}
