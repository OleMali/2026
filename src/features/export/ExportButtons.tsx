import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/Button'
import { Dialog } from '@/components/Dialog'
import { IconButton } from '@/components/IconButton'
import { track } from '@/features/analytics/analytics'
import { decodeSong } from '@/features/music/decodeSong'
import { useSong } from '@/features/music/song'
import { useOrnaments } from '@/features/ornaments/store'
import { stage } from '@/features/tree/stage'
import { CLIP_LENGTH } from '@/features/tree/useRecorder'
import { saveVideo } from '@/lib/saveVideo'
import styles from './ExportButtons.module.css'
import { ShareOptions } from './ShareOptions'

type Clip = { status: 'filming' } | { status: 'ready'; file: File; url: string; sound: boolean } | { status: 'failed' }

export interface ExportButtonsProps {
  /** Written on the video. */
  title: string
  /** What the signature under a shared video calls this website. */
  site: string
}

/** Share and download. Both film the tree and show the clip before it goes anywhere. */
export function ExportButtons({ title, site }: ExportButtonsProps) {
  const [clip, setClip] = useState<Clip | null>(null)
  const [sharing, setSharing] = useState(false)
  const [progress, setProgress] = useState(0)
  const job = useRef<AbortController | null>(null)

  const url = clip?.status === 'ready' ? clip.url : null
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url])
  useEffect(() => () => job.current?.abort(), [])

  const film = async (purpose: 'share' | 'download') => {
    const startedAt = performance.now()
    track('start_video', { purpose, memories: useOrnaments.getState().slots.length })
    useOrnaments.getState().setOpen(null)
    const { signal } = (job.current = new AbortController())
    setProgress(0)
    setClip({ status: 'filming' })
    try {
      // Pressed before the scene had loaded.
      while (!stage.record) {
        await new Promise((resolve) => setTimeout(resolve, 100))
        signal.throwIfAborted()
      }
      const { song } = useSong.getState()
      const sound = song ? await decodeSong(song.blob, CLIP_LENGTH) : null
      signal.throwIfAborted()
      const blob = await stage.record({ title, sound, signal, onProgress: setProgress })
      if (signal.aborted) return
      track('video_ready', { purpose, seconds: Math.round((performance.now() - startedAt) / 1000), own_song: sound !== null })
      const file = new File([blob], '2026.mp4', { type: blob.type })
      setClip({ status: 'ready', file, url: URL.createObjectURL(file), sound: sound !== null })
    } catch (error) {
      if (signal.aborted) return
      console.error(error)
      track('video_failed', { purpose, reason: error instanceof Error ? error.name : 'unknown' })
      setClip({ status: 'failed' })
    }
  }

  const purpose = sharing ? 'share' : 'download'

  const close = () => {
    if (clip?.status === 'filming') track('cancel_video', { purpose, percent: Math.round(progress * 100) })
    job.current?.abort()
    setClip(null)
  }

  const file = clip?.status === 'ready' ? clip.file : null

  const save = async (file: File) => {
    if (await saveVideo(file)) track('download_video', { memories: useOrnaments.getState().slots.length })
  }

  return (
    <>
      <IconButton
        icon="share-network"
        label="Share"
        variant="ghost"
        onClick={() => {
          setSharing(true)
          void film('share')
        }}
      />
      <IconButton
        icon="download-simple"
        label="Download"
        onClick={() => {
          setSharing(false)
          void film('download')
        }}
      />
      <Dialog title={sharing ? 'Share' : 'Preview'} open={clip !== null} onClose={close}>
        <div className={styles.preview} data-small={sharing || undefined}>
          {clip?.status === 'filming' && (
            <label className={styles.progress}>
              Making your video
              <progress value={progress} />
            </label>
          )}
          {clip?.status === 'ready' && (
            // Browsers only start it by themselves without sound. The controls turn it on.
            <video src={clip.url} autoPlay loop muted playsInline controls={clip.sound} className={styles.video} />
          )}
          {clip?.status === 'failed' && <p role="alert">This browser couldn't make an MP4. Try Chrome or Safari.</p>}
        </div>
        {sharing ? (
          <ShareOptions title={title} site={site} filming={clip?.status === 'filming'} file={file} />
        ) : (
          <Button variant="primary" size="large" disabled={!file} onClick={() => file && void save(file)}>
            Save MP4
          </Button>
        )}
      </Dialog>
    </>
  )
}
