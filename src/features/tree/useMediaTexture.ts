import { useEffect, useState } from 'react'
import { CanvasTexture, SRGBColorSpace, type Texture, VideoTexture } from 'three'
import { mediaUrl } from '@/features/ornaments/mediaUrl'
import type { Media } from '@/features/ornaments/slots'

/** Enough for an opened ball. Phones have smaller balls and less memory. */
const maxSize = () => (matchMedia('(pointer: coarse)').matches ? 640 : 1024)

/** The photo or video as a texture, cropped to a centered square. */
export function useMediaTexture(media: Media | null): Texture | null {
  const [texture, setTexture] = useState<Texture | null>(null)

  useEffect(() => {
    if (!media) return
    let current: Texture | undefined
    let cancelled = false
    const show = (next: Texture) => {
      next.colorSpace = SRGBColorSpace
      next.anisotropy = 8
      current = next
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
      void createImageBitmap(media.blob).then((bitmap) => {
        if (cancelled) return bitmap.close()
        const canvas = document.createElement('canvas')
        const side = Math.min(bitmap.width, bitmap.height)
        const size = Math.min(side, maxSize())
        canvas.width = canvas.height = size
        const context = canvas.getContext('2d')!
        context.imageSmoothingQuality = 'high'
        context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size)
        bitmap.close()
        show(new CanvasTexture(canvas))
      })
    }

    return () => {
      cancelled = true
      setTexture(null)
      current?.dispose()
      if (video) {
        video.pause()
        video.removeAttribute('src')
        video.load()
      }
    }
    // By id: a new title on the same photo must not load it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [media?.id])

  return texture
}
