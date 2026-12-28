import { useThree } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import { CanvasTexture, SRGBColorSpace, type Texture, VideoTexture } from 'three'
import { mediaUrl } from '@/features/ornaments/mediaUrl'
import type { Media } from '@/features/ornaments/slots'
import { takeTurns } from '@/lib/takeTurns'

/** Enough for an opened ball. Phones have smaller balls and less memory. */
const maxSize = () => (matchMedia('(pointer: coarse)').matches ? 640 : 1024)
/** Half the pixels, for balls on a crowded tree. */
const SMALLER = Math.SQRT1_2

const oneOfFew = takeTurns(4)

/** The middle of a photo, as a square. */
async function drawPhoto(blob: Blob, largest: number) {
  const bitmap = await createImageBitmap(blob)
  const canvas = document.createElement('canvas')
  const side = Math.min(bitmap.width, bitmap.height)
  const size = Math.round(Math.min(side, largest))
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')!
  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size)
  bitmap.close()
  return canvas
}

/** Goes up when the browser took the graphics memory away and gave it back empty, like after a long time in the background. */
function useRestored() {
  const canvas = useThree((state) => state.gl.domElement)
  const [times, setTimes] = useState(0)
  useEffect(() => {
    const onRestored = () => setTimes((before) => before + 1)
    canvas.addEventListener('webglcontextrestored', onRestored)
    return () => canvas.removeEventListener('webglcontextrestored', onRestored)
  }, [canvas])
  return times
}

/** The photo or video as a texture, cropped to a centered square. `small` saves memory; a video ignores it. */
export function useMediaTexture(media: Media | null, small: boolean): Texture | null {
  const [texture, setTexture] = useState<Texture | null>(null)
  const smaller = small && media?.kind === 'image'
  const restored = useRestored()

  useEffect(() => {
    if (!media) return
    let cancelled = false
    const show = (next: Texture) => {
      next.colorSpace = SRGBColorSpace
      next.anisotropy = 8
      setTexture(next)
    }

    let video: HTMLVideoElement | undefined
    if (media.kind === 'video') {
      video = document.createElement('video')
      Object.assign(video, { src: mediaUrl(media), muted: true, loop: true, playsInline: true })
      const element = video
      video.onloadeddata = () => {
        if (cancelled) return
        const next = new VideoTexture(element)
        const { videoWidth: width, videoHeight: height } = element
        next.repeat.set(Math.min(1, height / width), Math.min(1, width / height))
        next.offset.set((1 - next.repeat.x) / 2, (1 - next.repeat.y) / 2)
        show(next)
      }
      void video.play().catch(() => {}) // Low Power Mode blocks autoplay. The first frame still shows.
    } else {
      const size = maxSize() * (smaller ? SMALLER : 1)
      void oneOfFew(async () => {
        if (cancelled) return
        const canvas = await drawPhoto(media.blob, size)
        if (cancelled) return
        const next = new CanvasTexture(canvas)
        // The graphics card has its own copy now. A hundred of these would be too much for a phone.
        next.onUpdate = () => {
          canvas.width = canvas.height = 0
        }
        show(next)
      })
    }

    return () => {
      cancelled = true
      if (video) {
        video.pause()
        video.removeAttribute('src')
        video.load()
      }
    }
    // By id: a new title on the same photo must not load it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [media?.id, smaller, restored])

  // The old size stays until the new one is on the ball, so nothing flashes.
  useEffect(() => () => texture?.dispose(), [texture])

  return texture
}
