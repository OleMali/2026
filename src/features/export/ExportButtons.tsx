import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/Button'
import { Dialog } from '@/components/Dialog'
import { IconButton } from '@/components/IconButton'
import { useOrnaments } from '@/features/ornaments/store'
import { stage } from '@/features/tree/stage'
import { downloadBlob } from '@/lib/downloadBlob'
import { canShareFile, shareFile } from '@/lib/shareFile'
import styles from './ExportButtons.module.css'

type Clip = { status: 'filming' } | { status: 'ready'; file: File; url: string } | { status: 'failed' }

export interface ExportButtonsProps {
  /** Written on the video. */
  title: string
}

/** Share and download. Both film the tree and show the clip before it goes anywhere. */
export function ExportButtons({ title }: ExportButtonsProps) {
  const [clip, setClip] = useState<Clip | null>(null)
  const [sharing, setSharing] = useState(false)
  const [progress, setProgress] = useState(0)
  const job = useRef<AbortController | null>(null)

  const url = clip?.status === 'ready' ? clip.url : null
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url])
  useEffect(() => () => job.current?.abort(), [])

  const film = async () => {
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
      const blob = await stage.record({ title, signal, onProgress: setProgress })
      if (signal.aborted) return
      const file = new File([blob], '2026.mp4', { type: blob.type })
      setClip({ status: 'ready', file, url: URL.createObjectURL(file) })
    } catch (error) {
      if (signal.aborted) return
      console.error(error)
      setClip({ status: 'failed' })
    }
  }

  const close = () => {
    job.current?.abort()
    setClip(null)
  }

  const file = clip?.status === 'ready' ? clip.file : null
  // Until there is a file to ask about, assume the browser can share it.
  const willShare = sharing && (!file || canShareFile(file))

  return (
    <>
      <IconButton
        icon="share-network"
        label="Share"
        variant="ghost"
        onClick={() => {
          setSharing(true)
          void film()
        }}
      />
      <IconButton
        icon="download-simple"
        label="Download"
        onClick={() => {
          setSharing(false)
          void film()
        }}
      />
      <Dialog title="Preview" open={clip !== null} onClose={close}>
        <div className={styles.preview}>
          {clip?.status === 'filming' && (
            <label className={styles.progress}>
              Making your video
              <progress value={progress} />
            </label>
          )}
          {clip?.status === 'ready' && <video src={clip.url} autoPlay loop muted playsInline className={styles.video} />}
          {clip?.status === 'failed' && <p role="alert">This browser couldn't make an MP4. Try Chrome or Safari.</p>}
        </div>
        {/* Sharing needs its own press: browsers only allow it right after one, and filming takes longer than that. */}
        <Button
          variant="primary"
          disabled={!file}
          onClick={() => file && (willShare ? void shareFile(file) : downloadBlob(file, file.name))}
        >
          {willShare ? 'Share' : 'Save MP4'}
        </Button>
      </Dialog>
    </>
  )
}
