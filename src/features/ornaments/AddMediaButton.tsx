import { IconButton } from '@/components/IconButton'
import { useOrnaments } from './store'

/** Shows and hides the square that opens your photos. */
export function AddMediaButton() {
  const picking = useOrnaments((state) => state.picking)
  const { setPicking } = useOrnaments.getState()

  return (
    <IconButton
      icon="plus"
      label="Add photos or videos"
      variant="ghost"
      aria-expanded={picking}
      onClick={() => setPicking(!picking)}
    />
  )
}
