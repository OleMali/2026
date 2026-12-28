import { addAfterEffect, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { readToken } from '@/tokens/readToken'
import { clipLayout } from './clipLayout'
import { stage } from './stage'

/** Seconds. */
export const CLIP_LENGTH = 20
const FPS = 30
const LONG_EDGE = 1920

export interface RecordOptions {
  /** Written above the tree. */
  title: string
  /** What is heard, as long as the clip. */
  sound: AudioBuffer | null
  signal: AbortSignal
  /** From 0 to 1. */
  onProgress: (progress: number) => void
}

/**
 * Registers a function that films one full turn of the tree as an MP4.
 * It ends where it starts, so the clip loops. Filming runs in real time,
 * because the videos inside the balls do too.
 */
export function useRecorder() {
  const gl = useThree((state) => state.gl)
  useEffect(() => {
    stage.record = (options) => record(gl.domElement, options)
    return () => {
      stage.record = null
    }
  }, [gl])
}

async function record(source: HTMLCanvasElement, { title, sound, signal, onProgress }: RecordOptions): Promise<Blob> {
  // Only people who download pay for the encoder.
  const { AudioBufferSource, BufferTarget, CanvasSource, getFirstEncodableVideoCodec, Mp4OutputFormat, Output, QUALITY_HIGH } =
    await import('mediabunny')

  const scale = Math.min(1, LONG_EDGE / Math.max(source.width, source.height))
  const even = (value: number) => Math.round((value * scale) / 2) * 2 // H.264 can't do odd sizes.
  const canvas = document.createElement('canvas')
  canvas.width = even(source.width)
  canvas.height = even(source.height)
  const context = canvas.getContext('2d', { alpha: false })!
  context.imageSmoothingQuality = 'high'

  // H.264 first: it's the one every phone and chat app plays.
  const codec = await getFirstEncodableVideoCodec(['avc', 'hevc', 'av1', 'vp9'], canvas)
  if (!codec) throw new Error('This browser has no MP4 encoder')
  if (sound) await allowSound()
  signal.throwIfAborted()

  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() })
  const video = new CanvasSource(canvas, { codec, bitrate: QUALITY_HIGH })
  output.addVideoTrack(video, { frameRate: FPS })
  // AAC, for the same reason as H.264.
  const audio = sound && new AudioBufferSource({ codec: 'aac', bitrate: QUALITY_HIGH })
  if (audio) output.addAudioTrack(audio)
  await output.start()

  const { rotation } = stage
  // There is no toolbar in the clip, so the title and the tree get the whole frame.
  const { fontSize, baseline, tree } = clipLayout(source.clientWidth, source.clientHeight)
  stage.frame = tree
  const pixels = canvas.width / source.clientWidth
  const drawTitle = () => {
    context.font = `${readToken('--weight-medium')} ${fontSize * pixels}px ${readToken('--font-sans')}`
    context.fillStyle = readToken('--fg')
    context.textAlign = 'center'
    context.fillText(title, canvas.width / 2, baseline * pixels)
  }
  stage.velocity = 0

  try {
    await new Promise<void>((resolve, reject) => {
      const total = CLIP_LENGTH * FPS
      let elapsed = 0
      let last: number | null = null
      let lastFrame = -1
      let encoding = false
      let warmup = 2 // Let the new framing reach the screen first.

      const finish = (error?: unknown) => {
        stop()
        signal.removeEventListener('abort', onAbort)
        if (error) reject(error)
        else resolve()
      }
      const onAbort = () => finish(signal.reason)
      signal.addEventListener('abort', onAbort)

      // Right after three.js draws. A moment later the browser clears the WebGL buffer.
      const stop = addAfterEffect((now) => {
        if (warmup-- > 0) return
        // A hidden tab gets no frames. Capping the step pauses the film instead of skipping ahead.
        elapsed += last === null ? 0 : Math.min((now - last) / 1000, 0.1)
        last = now
        const frame = Math.floor(elapsed * FPS)
        if (frame >= total) {
          if (!encoding) finish()
          return
        }
        if (frame > lastFrame && !encoding) {
          encoding = true
          lastFrame = frame
          context.drawImage(source, 0, 0, canvas.width, canvas.height)
          drawTitle()
          video.add(frame / FPS, 1 / FPS).then(() => {
            encoding = false
          }, finish)
          onProgress(frame / total)
        }
        stage.rotation = rotation + (elapsed / CLIP_LENGTH) * Math.PI * 2
      })
    })
    if (audio) await audio.add(sound)
    await output.finalize()
  } catch (error) {
    await output.cancel()
    throw error
  } finally {
    stage.frame = null
    stage.rotation = rotation
  }
  return new Blob([output.target.buffer!], { type: 'video/mp4' })
}

/** Firefox and older iPhones can't write AAC themselves. They load an encoder, which is about as big as a photo. */
async function allowSound() {
  const { canEncodeAudio } = await import('mediabunny')
  if (await canEncodeAudio('aac')) return
  const { registerAacEncoder } = await import('@mediabunny/aac-encoder')
  registerAacEncoder()
}
