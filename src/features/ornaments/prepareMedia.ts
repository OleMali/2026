import { isAppleTouch } from '@/lib/isAppleTouch'
import { takeTurns } from '@/lib/takeTurns'
import type { Media } from './slots'

const MAX_EDGE = 1400 // Leaves about 1024 for the short side, which is what a ball shows when you zoom in.

/** One at a time on phones. They close a page that uses too much memory. */
const oneOfFew = takeTurns(isAppleTouch() ? 1 : 4)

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
  const canvas = document.createElement('canvas')
  await drawSmaller(file, canvas)
  try {
    return await encode(canvas)
  } finally {
    canvas.width = canvas.height = 0 // Safari keeps the memory much longer otherwise.
  }
}

async function drawSmaller(file: File, canvas: HTMLCanvasElement) {
  const image = await openImage(file)
  const scale = Math.min(1, MAX_EDGE / Math.max(image.naturalWidth, image.naturalHeight))
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
  const context = canvas.getContext('2d')!
  context.imageSmoothingQuality = 'high'
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.src = '' // The same: an opened photo takes a hundred megabytes.
  if (makesWebp()) return
  // JPEG can't be see-through. Without this, those parts turn black.
  context.globalCompositeOperation = 'destination-over'
  context.fillStyle = 'white'
  context.fillRect(0, 0, canvas.width, canvas.height)
}

const encode = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Encoding failed'))),
      makesWebp() ? 'image/webp' : 'image/jpeg',
      0.9,
    ),
  )

/** Safari can't. It makes a PNG instead, which is slow and eight times bigger than a JPEG. */
let webp: boolean | undefined
function makesWebp() {
  if (webp === undefined) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    webp = canvas.toDataURL('image/webp').startsWith('data:image/webp')
  }
  return webp
}

/** An image element, because iPhones open a big photo faster this way than with createImageBitmap. */
async function openImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file)
  const image = new Image()
  image.src = url
  try {
    await image.decode()
    return image
  } finally {
    URL.revokeObjectURL(url)
  }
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
