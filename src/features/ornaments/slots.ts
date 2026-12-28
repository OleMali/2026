import type { Place } from '@/features/tree/hang'

export interface Media {
  id: string
  /** Missing on photos saved by an older version. */
  addedAt?: number
  kind: 'image' | 'video'
  blob: Blob
  /** Written by the user, under the enlarged ball. */
  title?: string
  /** Where the user hung it. Without one, the layout decides. */
  place?: Place
}

/** One ball per item. The order decides where each one hangs, unless it has a place: the first ones face the viewer. */
export type Slots = readonly Media[]

export const MAX_BALLS = 100

/** Adds what fits and hands back the rest. */
export function addMedia(slots: Slots, media: Media[]): { slots: Slots; leftover: Media[] } {
  const room = MAX_BALLS - slots.length
  return { slots: [...slots, ...media.slice(0, room)], leftover: media.slice(room) }
}

export function swapSlots(slots: Slots, a: number, b: number): Slots {
  const [first, second] = [slots[a], slots[b]]
  if (!first || !second) return slots
  // The photos trade balls. The balls stay where they hang.
  return slots.map((media, i) =>
    i === a ? { ...second, place: first.place } : i === b ? { ...first, place: second.place } : media,
  )
}

export const removeSlot = (slots: Slots, index: number): Slots => slots.filter((_, i) => i !== index)

/** Puts a deleted one back where it was, or as close as the tree still goes. */
export const insertSlot = (slots: Slots, index: number, media: Media): Slots =>
  slots.length < MAX_BALLS ? [...slots.slice(0, index), media, ...slots.slice(index)] : slots

export const replaceMedia = (slots: Slots, id: string, next: Media): Slots =>
  slots.map((media) => (media.id === id ? next : media))

/** The one added last, wherever it hangs now. */
export function latestMedia(slots: Slots): Media | null {
  return slots.reduce<Media | null>(
    (latest, media) => ((media.addedAt ?? 0) >= (latest?.addedAt ?? 0) ? media : latest),
    null,
  )
}
