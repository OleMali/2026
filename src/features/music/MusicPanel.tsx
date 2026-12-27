import clsx from 'clsx'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/Button'
import { TextField } from '@/components/TextField'
import styles from './MusicPanel.module.css'
import { parseSpotifyLink } from './parseSpotifyLink'
import { SpotifyPlayer } from './SpotifyPlayer'

/** The buttons that open the panel point at it with aria-controls. */
export const MUSIC_PANEL_ID = 'music-panel'

export interface MusicPanelProps {
  uri: string
  open: boolean
  onClose: () => void
  onChange: (uri: string) => void
}

/** The player and the field for your own link. It stays mounted while closed, so the music keeps playing. */
export function MusicPanel({ uri, open, onClose, onChange }: MusicPanelProps) {
  const panel = useRef<HTMLElement>(null)
  const [error, setError] = useState('')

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
      <SpotifyPlayer uri={uri} />
      <form
        className={styles.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          const form = event.currentTarget
          const next = parseSpotifyLink(String(new FormData(form).get('link')))
          if (!next) return setError('Paste a link that starts with open.spotify.com')
          setError('')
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
    </section>
  )
}
