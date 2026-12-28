import { useEffect } from 'react'
import { Icon } from '@/components/Icon'
import { IconButton } from '@/components/IconButton'
import { player, usePlayer } from './player'
import type { Song } from './song'
import styles from './SongPlayer.module.css'

export interface SongPlayerProps {
  song: Song
  onRemove: () => void
}

/** Plays your own file, over and over. The record in the toolbar controls it, like Spotify. */
export function SongPlayer({ song, onRemove }: SongPlayerProps) {
  useEffect(() => {
    const url = URL.createObjectURL(song.blob)
    const audio = new Audio(url)
    audio.loop = true
    audio.onplay = () => usePlayer.setState({ playing: true })
    audio.onpause = () => usePlayer.setState({ playing: false })
    const play = () => void audio.play().catch(() => usePlayer.setState({ playing: false })) // The browser said no.
    const disconnect = player.connect({
      play,
      resume: play,
      pause: () => audio.pause(),
      restart: () => {
        audio.currentTime = 0
      },
    })
    return () => {
      audio.onplay = audio.onpause = null
      audio.pause()
      audio.removeAttribute('src')
      disconnect()
      URL.revokeObjectURL(url)
    }
  }, [song])

  return (
    <div className={styles.song}>
      <span className={styles.thumbnail}>
        <Icon name="music-notes" />
      </span>
      <span className={styles.name}>{song.name}</span>
      <IconButton icon="x" label="Remove your song" variant="ghost" onClick={onRemove} />
    </div>
  )
}
