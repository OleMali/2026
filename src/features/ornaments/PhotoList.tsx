import { useOrnaments } from './store'

/** The tree for people who can't use a pointer: a canvas has nothing to focus or read out. */
export function PhotoList() {
  const slots = useOrnaments((state) => state.slots)
  const { remove, swap } = useOrnaments.getState()

  return (
    <ul className="sr-only" aria-label="Memories on the tree">
      {slots.map((media, slot) => {
        const next = (slot + 1) % slots.length
        return (
          <li key={media.id}>
            {media.kind === 'video' ? 'Video' : 'Photo'} on ball {slot + 1}
            {media.title && `: ${media.title}`}
            {next !== slot && (
              <button type="button" onClick={() => swap(slot, next)}>
                Swap with ball {next + 1}
              </button>
            )}
            <button type="button" onClick={() => remove(slot)}>
              Delete
            </button>
          </li>
        )
      })}
    </ul>
  )
}
