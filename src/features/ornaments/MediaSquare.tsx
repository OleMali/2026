import { useEffect, useState } from 'react'
import { Button } from '@/components/Button'
import { Dialog } from '@/components/Dialog'
import { Glass } from '@/components/Glass'
import { Icon } from '@/components/Icon'
import styles from './MediaSquare.module.css'
import { mediaUrl } from './mediaUrl'
import { FILES_ID, openFiles } from './openFiles'
import { latestMedia, type Media } from './slots'
import { useOrnaments } from './store'

const LABEL = 'Add photos or videos'

/** Same condition as in the CSS. */
const hasMouse = () => matchMedia('(hover: hover) and (pointer: fine)').matches

/**
 * The way to your photos.
 * - Touch: like the square in Instagram's camera. It shows the last photo you added and opens the gallery.
 *   The phone asks for access and shares only what you pick. A web page can't see the rest.
 * - Mouse: it opens a place to drop files or choose them from a folder.
 */
export function MediaSquare() {
  const [choosing, setChoosing] = useState(false)
  const [dragging, setDragging] = useState(false)
  const picking = useOrnaments((state) => state.picking)
  const busy = useOrnaments((state) => state.busy)
  /** The square shows itself then, so you see every photo that comes in. It leaves together with their number. */
  const arriving = useOrnaments((state) => state.busy || state.uploaded > 0)
  const latest = useOrnaments((state) => state.arriving ?? latestMedia(state.slots))

  const add = (files: FileList | null | undefined) => {
    setChoosing(false)
    void useOrnaments.getState().add([...(files ?? [])])
  }

  // The whole page takes files. Without this, one dropped beside the target would replace the page.
  useEffect(() => {
    const carriesFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files')
    const onOver = (event: DragEvent) => {
      if (!carriesFiles(event)) return
      event.preventDefault()
      setDragging(true)
    }
    const onLeave = (event: DragEvent) => event.relatedTarget === null && setDragging(false)
    const onDrop = (event: DragEvent) => {
      if (!carriesFiles(event)) return
      event.preventDefault()
      setDragging(false)
      add(event.dataTransfer?.files)
    }
    window.addEventListener('dragover', onOver)
    window.addEventListener('dragleave', onLeave)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragover', onOver)
      window.removeEventListener('dragleave', onLeave)
      window.removeEventListener('drop', onDrop)
    }
  }, [])

  return (
    <>
      <input
        id={FILES_ID}
        type="file"
        accept="image/*,video/*"
        multiple
        hidden
        onChange={(event) => {
          add(event.target.files)
          event.target.value = '' // Lets the same file be picked again after deleting it.
        }}
      />
      {(picking || arriving) && (
        <button
          type="button"
          data-theme="foil" // The same glass as the toolbar.
          autoFocus={!busy} // Keyboard users get here straight from the toolbar button.
          aria-label={LABEL}
          aria-busy={busy}
          data-arriving={arriving || undefined}
          disabled={busy}
          className={styles.square}
          onClick={() => (hasMouse() ? setChoosing(true) : openFiles())}
        >
          <Glass aria-hidden className={styles.glass} />
          <Icon name="plus" />
          <span className={styles.label}>{LABEL}</span>
          <span className={styles.latest}>
            <Latest media={latest} />
          </span>
        </button>
      )}
      <Dialog glass title={LABEL} open={choosing} onClose={() => setChoosing(false)}>
        <div className={styles.drop} data-over={dragging || undefined}>
          <Icon name="images" />
          Drag and drop here
        </div>
        <Button variant="primary" size="large" onClick={openFiles}>
          Choose files
        </Button>
      </Dialog>
    </>
  )
}

/** The one before stays underneath until the new one has loaded, so nothing flashes. */
function Latest({ media }: { media: Media | null }) {
  const [loaded, setLoaded] = useState(media)
  if (!media) return null
  const both = loaded && loaded.id !== media.id ? [loaded, media] : [media]
  return both.map((item) =>
    item.kind === 'image' ? (
      <img key={item.id} src={mediaUrl(item)} alt="" onLoad={() => setLoaded(item)} />
    ) : (
      // The time makes phones paint a frame of a video that isn't playing.
      <video key={item.id} src={`${mediaUrl(item)}#t=0.1`} muted playsInline preload="metadata" onLoadedData={() => setLoaded(item)} />
    ),
  )
}
