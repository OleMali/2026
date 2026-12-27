import clsx from 'clsx'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/Button'
import { TextField } from '@/components/TextField'
import styles from './MusicPanel.module.css'
import { parseSpotifyLink } from './parseSpotifyLink'
import { player, usePlayer } from './player'
import { openSong, restoreSong, setSong, useSong } from './song'
import { SongPlayer } from './SongPlayer'
import { SpotifyPlayer } from './SpotifyPlayer'

/** The buttons that open the panel point at it with aria-controls. */
export const MUSIC_PANEL_ID = 'music-panel'

export interface MusicPanelProps {
  uri: string
  open: boolean
  onClose: () => void
  onChange: (uri: string) => void
}

/** The player, the field for a Spotify link, and the button for your own file. It stays mounted while closed, so the music keeps playing. */
export function MusicPanel({ uri, open, onClose, onChange }: MusicPanelProps) {
  const panel = useRef<HTMLElement>(null)
  const files = useRef<HTMLInputElement>(null)
  const song = useSong((state) => state.song)
  const [error, setError] = useState('')
  const [songError, setSongError] = useState('')
  const [opening, setOpening] = useState(false)

  useEffect(() => void restoreSong(), [])

  // Music plays from the start if the browser allows it. Most wait for the first tap or key press anywhere.
  useEffect(() => {
    player.play()
    // Not pointerdown: on touch screens only the end of a tap counts as permission to play.
    const events = ['pointerup', 'keydown'] as const
    const stopWaiting = () => events.forEach((name) => window.removeEventListener(name, onInteract))
    const onInteract = ({ target }: Event) => {
      stopWaiting()
      // The record is about to stop what already plays.
      const onRecord = target instanceof Element && target.closest(`[aria-controls="${MUSIC_PANEL_ID}"]`)
      if (!(onRecord && usePlayer.getState().playing)) player.playAllowed()
    }
    events.forEach((name) => window.addEventListener(name, onInteract))
    return stopWaiting
  }, [])

  const addSong = async (file: File) => {
    setSongError('')
    setOpening(true)
    try {
      const next = await openSong(file)
      player.playNext()
      setSong(next)
    } catch (reason) {
      setSongError((reason as Error).message)
    } finally {
      setOpening(false)
    }
  }

  useEffect(() => {
    if (!open) return
    const onPress = ({ target }: PointerEvent) => {
      if (!(target instanceof Element) || panel.current?.contains(target)) return
      // Its own buttons decide for themselves. Closing here would make them open it again.
      if (!target.closest(`[aria-controls="${MUSIC_PANEL_ID}"]`)) onClose()
    }
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('pointerdown', onPress, true)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onPress, true)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  return (
    <section
      ref={panel}
      id={MUSIC_PANEL_ID}
      aria-label="Music"
      className={clsx(styles.panel, open && styles.open)}
    >
      {song ? (
        <SongPlayer key={song.id} song={song} onRemove={() => setSong(null)} />
      ) : song === null ? (
        <SpotifyPlayer uri={uri} />
      ) : null}
      <form
        className={styles.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          const form = event.currentTarget
          const next = parseSpotifyLink(String(new FormData(form).get('link')))
          if (!next) return setError('Paste a link that starts with open.spotify.com')
          setError('')
          if (song) {
            player.playNext()
            setSong(null)
          }
          onChange(next)
          form.reset()
          onClose()
        }}
      >
        <TextField
          label="Spotify link"
          name="link"
          type="url"
          inputMode="url"
          autoComplete="off"
          enterKeyHint="done"
          error={error}
          onChange={() => setError('')}
        />
        <Button type="submit">Add</Button>
      </form>
      <div className={styles.own}>
        <Button disabled={opening} onClick={() => files.current!.click()}>
          Add your own song
        </Button>
        <p>Only your own song can be heard in the video.</p>
        {songError && <p role="alert">{songError}</p>}
        <input
          ref={files}
          type="file"
          accept="audio/*,.mp3,.m4a,.aac,.wav,.flac,.ogg"
          aria-label="Your own song"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = '' // Lets the same file be picked again after removing it.
            if (file) void addSong(file)
          }}
        />
      </div>
    </section>
  )
}
