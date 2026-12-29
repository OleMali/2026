import { useRef, useState } from 'react'
import { Button, type ButtonProps } from '@/components/Button'
import { track } from '@/features/analytics/analytics'
import styles from './AddSong.module.css'
import { player } from './player'
import { openSong, setSong } from './song'

export interface AddSongProps {
  /** Why someone would want to. */
  note: string
  /** Large in a window, like its other buttons. */
  size?: ButtonProps['size']
  disabled?: boolean
  onAdded?: () => void
}

/** Opens your own audio file. It starts to play instead of what was on. */
export function AddSong({ note, size, disabled = false, onAdded }: AddSongProps) {
  const files = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [opening, setOpening] = useState(false)

  const add = async (file: File) => {
    setError('')
    setOpening(true)
    try {
      const song = await openSong(file)
      player.playNext()
      setSong(song)
      track('choose_music', { source: 'own file' })
      onAdded?.()
    } catch (reason) {
      setError((reason as Error).message)
      track('music_failed', { source: 'own file' })
    } finally {
      setOpening(false)
    }
  }

  return (
    <div className={styles.own}>
      <p>{note}</p>
      <Button size={size} disabled={disabled || opening} onClick={() => files.current!.click()}>
        Add own music file
      </Button>
      {error && <p role="alert">{error}</p>}
      <input
        ref={files}
        type="file"
        accept="audio/*,.mp3,.m4a,.aac,.wav,.flac,.ogg"
        aria-label="Your own song"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = '' // Lets the same file be picked again after removing it.
          if (file) void add(file)
        }}
      />
    </div>
  )
}
