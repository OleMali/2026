import { createStore, get, getMany } from 'idb-keyval'
import type { Media, Slots } from './slots'

// The app's first name. Changing it would empty everyone's tree.
const TREE = 'my-2026:slots'
const FILE = 'my-2026:file:'

/** The one idb-keyval uses when it isn't given any. */
const database = createStore('keyval-store', 'keyval')

/** The tree is saved without the photos and videos. Each of those has its own entry, so it's written only once. */
type Saved = Omit<Media, 'blob'> & {
  /** Only in trees saved by an older version. */
  blob?: Blob
}

export async function loadTree(): Promise<Media[] | undefined> {
  const saved = await get<(Saved | null)[]>(TREE)
  if (!saved) return
  // Older versions had a fixed number of balls and saved the empty ones as null.
  const items = saved.filter((item) => item !== null)
  const files = await getMany<Blob>(items.map(({ id }) => FILE + id))
  return items.flatMap((item, i) => {
    const blob = item.blob ?? files[i]
    return blob ? [{ ...item, blob }] : []
  })
}

/** All or nothing: if there isn't enough space, the last saved tree stays. */
export const saveTree = (slots: Slots) =>
  database('readwrite', (store) => {
    const done = new Promise<void>((resolve, reject) => {
      store.transaction.oncomplete = () => resolve()
      store.transaction.onabort = () => reject(store.transaction.error)
    })
    const keys = store.getAllKeys()
    keys.onsuccess = () => {
      const files = new Set(keys.result.map(String).filter((key) => key.startsWith(FILE)))
      const tree = slots.map(({ blob, ...rest }): Saved => {
        if (!files.delete(FILE + rest.id)) store.put(blob, FILE + rest.id)
        return rest
      })
      // What is left belongs to deleted photos.
      for (const key of files) store.delete(key)
      store.put(tree, TREE)
    }
    return done
  })
