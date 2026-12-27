import { Glass } from '@/components/Glass'
import { Icon } from '@/components/Icon'
import { MUSIC_PANEL_ID } from './MusicPanel'
import styles from './SongChip.module.css'
import { useSong } from './useSong'

export interface SongChipProps {
  uri: string
  open: boolean
  onClick: () => void
  className?: string
}

/** The song of the tree. Pressing it opens the music panel and leaves the music alone. */
export function SongChip({ uri, open, onClick, className }: SongChipProps) {
  const song = useSong(uri)
  const title = song?.title ?? 'Music'

  return (
    <Glass className={className}>
      <button
        type="button"
        className={styles.chip}
        aria-label={`Change the song: ${title}`}
        aria-expanded={open}
        aria-controls={MUSIC_PANEL_ID}
        title={title}
        onClick={onClick}
      >
        {song?.cover ? <img className={styles.cover} src={song.cover} alt="" /> : <Icon name="music-notes" />}
        <span className={styles.title}>{title}</span>
      </button>
    </Glass>
  )
}
