import { useState } from 'react'
import { Button } from '@/components/Button'
import { Dialog } from '@/components/Dialog'
import { Glass } from '@/components/Glass'
import { IconButton } from '@/components/IconButton'
import styles from './StartOver.module.css'
import { useOrnaments } from './store'
import { useDeleteAll } from './useDeleteAll'

/** Deletes every photo and video, after asking. An empty tree has nothing to delete, so the broom hides. */
export function StartOver() {
  const [asking, setAsking] = useState(false)
  const hasPhotos = useOrnaments((state) => state.slots.length > 0 && !state.vanishing)
  const deleteAll = useDeleteAll()
  const close = () => setAsking(false)

  return (
    <>
      {hasPhotos && (
        <Glass data-theme="foil" className={styles.broom}>
          <IconButton icon="broom" label="Delete all" variant="ghost" onClick={() => setAsking(true)} />
        </Glass>
      )}
      <Dialog alert glass title="Are you sure you want to delete all?" open={asking} onClose={close}>
        <div className={styles.answers}>
          <Button size="large" onClick={close}>
            Cancel
          </Button>
          <Button
            variant="danger"
            size="large"
            onClick={() => {
              close()
              deleteAll()
            }}
          >
            Proceed
          </Button>
        </div>
      </Dialog>
    </>
  )
}
