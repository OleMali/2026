import { IconButton } from '@/components/IconButton'
import styles from './MusicButton.module.css'
import { MUSIC_PANEL_ID } from './MusicPanel'
import { player, usePlayer } from './player'

export interface MusicButtonProps {
  open: boolean
  onClick: () => void
}

/**
 * A record that spins while music plays. Pressing it stops the music, pressing it again starts the
 * song over. It also shows and hides the music panel.
 */
export function MusicButton({ open, onClick }: MusicButtonProps) {
  const playing = usePlayer((state) => state.playing)
  return (
    <IconButton
      icon="vinyl-record"
      label={playing ? 'Stop music' : 'Play music'}
      variant="ghost"
      className={styles.record}
      data-playing={playing || undefined}
      aria-expanded={open}
      aria-controls={MUSIC_PANEL_ID}
      onClick={() => {
        if (playing) player.stop()
        else player.restart()
        onClick()
      }}
    />
  )
}
