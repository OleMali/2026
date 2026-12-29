import clsx from 'clsx'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/Button'
import { TextField } from '@/components/TextField'
import { track } from '@/features/analytics/analytics'
import { AddSong } from './AddSong'
import styles from './MusicPanel.module.css'
import { parseSpotifyLink } from './parseSpotifyLink'
import { player } from './player'
import { restoreSong, setSong, useSong } from './song'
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
  const song = useSong((state) => state.song)
  const [error, setError] = useState('')

  useEffect(() => void restoreSong(), [])

  // Music plays from the start if the browser allows it. Most wait for the first tap or key press anywhere.
  // After that it goes on until the record is pressed. If a call or another app stopped it, it comes back here.
  useEffect(() => {
    let touched = false
    const onReturn = () => !document.hidden && player.keepPlaying()
    const onInteract = ({ target }: Event) => {
      const onRecord = target instanceof Element && target.closest(`[aria-controls="${MUSIC_PANEL_ID}"]`)
      if (onRecord) touched = true // It decides for itself.
      else if (touched) player.keepPlaying()
      else {
        touched = true
        player.playAllowed()
      }
    }
    // Not pointerdown: on touch screens only the end of a tap counts as permission to play.
    const events = ['pointerup', 'keydown'] as const
    events.forEach((name) => window.addEventListener(name, onInteract))
    document.addEventListener('visibilitychange', onReturn)
    window.addEventListener('focus', onReturn)
    window.addEventListener('change', onReturn) // Photos were picked. Phones may go quiet meanwhile.
    return () => {
      events.forEach((name) => window.removeEventListener(name, onInteract))
      document.removeEventListener('visibilitychange', onReturn)
      window.removeEventListener('focus', onReturn)
      window.removeEventListener('change', onReturn)
    }
  }, [])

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
          if (!next) {
            track('music_failed', { source: 'spotify link' })
            return setError('Paste a link that starts with open.spotify.com')
          }
          setError('')
          if (song) {
            player.playNext()
            setSong(null)
          }
          onChange(next)
          track('choose_music', { source: 'spotify link' })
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
        <AddSong note="The downloaded video can only have the song you own" />
      </div>
    </section>
  )
}
