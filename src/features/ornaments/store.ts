import { create } from 'zustand'
import { track } from '@/features/analytics/analytics'
import { ballRadius } from '@/features/tree/ballLayout'
import { layerAt, type Place } from '@/features/tree/hang'
import { GONE_AT } from '@/features/tree/vanishTiming'
import { cannotOpen, formatOf } from './cannotOpen'
import { releaseMediaUrl } from './mediaUrl'
import { prepareMedia } from './prepareMedia'
import { addMedia, insertSlot, MAX_BALLS, removeSlot, replaceMedia, swapSlots, type Media, type Slots } from './slots'
import { loadTree, saveTree } from './storage'

const NOTHING: Slots = []
/** Plain balls, so an empty tree still looks like Christmas. The first photo replaces them. */
const PLAIN_BALLS = 14
/** Milliseconds between two groups of new photos. Redrawing and saving the tree for every single one would slow them down. */
const GROUP_EVERY = 1000

interface OrnamentsState {
  slots: Slots
  hovered: number | null
  /** The ball that was clicked: enlarged, in front of the tree, with its toolbar. */
  open: number | null
  /** The ball waiting for a partner after its swap button was pressed. It is highlighted. */
  swapFrom: number | null
  /** Every ball is selected and highlighted, ready to be deleted at once. */
  allSelected: boolean
  /** Every photo is turning into dust. They are already gone from storage. */
  vanishing: boolean
  /** The ball whose photo is being dragged. */
  carrying: number | null
  /** The ball under a dragged photo. */
  dropTarget: number | null
  /** Deletes in a row that the Undo button can still take back. */
  deleted: number
  /** The last thing that went wrong, in a few words. '' once its message is gone. */
  notice: string
  busy: boolean
  /** Balls the tree makes room for while photos are being added, so the others don't move for each new one. */
  expected: number
  /** Photos and videos added so far in this upload. 0 once its message is gone. */
  uploaded: number
  /** The one that was just prepared, on its way to the tree. */
  arriving: Media | null
  /** The square that opens your photos is showing. */
  picking: boolean

  add: (files: File[]) => Promise<void>
  /** Puts something else in a ball. An empty one gets its first photo. */
  replace: (slot: number, file: File) => Promise<void>
  remove: (slot: number) => void
  selectAll: () => void
  removeAll: () => void
  /** The same, but the tree shows it first. */
  vanishAll: () => void
  swap: (a: number, b: number) => void
  setTitle: (id: string, title: string) => void
  /** Hangs a ball somewhere else on the tree. */
  hang: (slot: number, place: Place) => void
  /** Takes back the last delete, replace, swap, or move. */
  undo: () => void
  /** Hides the Undo button. Ctrl+Z still works. */
  forgetDeleted: () => void
  forgetUploaded: () => void
  forgetNotice: () => void
  /** Lets go of everything that is open or selected. */
  rest: () => void
  setHovered: (slot: number | null) => void
  setOpen: (slot: number | null) => void
  setSwapFrom: (slot: number | null) => void
  setDropTarget: (slot: number | null) => void
  setPicking: (picking: boolean) => void
}

/**
 * How to reverse each change. null means there is no room for it now. Steps, not snapshots: photos added after a delete stay when the delete is undone.
 * Kept until the page closes.
 */
const undos: ((slots: Slots) => Slots | null)[] = []

/** By id: giving a photo a title makes a new object. */
const indexOf = (slots: Slots, { id }: Media) => slots.findIndex((media) => media.id === id)

let vanishTimer: ReturnType<typeof setTimeout> | undefined

const atRest = {
  hovered: null,
  open: null,
  swapFrom: null,
  allSelected: false,
  carrying: null,
  dropTarget: null,
  notice: '',
}

export const useOrnaments = create<OrnamentsState>((set, get) => ({
  slots: [],
  hovered: null,
  open: null,
  swapFrom: null,
  allSelected: false,
  vanishing: false,
  carrying: null,
  dropTarget: null,
  deleted: 0,
  notice: '',
  busy: false,
  expected: 0,
  uploaded: 0,
  arriving: null,
  picking: false,

  add: async (files) => {
    if (!files.length) return
    if (get().vanishing) get().removeAll() // Or the new ones would disappear with the old.
    const room = MAX_BALLS - get().slots.length
    const expected = Math.min(MAX_BALLS, get().slots.length + files.length)
    set({ busy: true, expected, notice: '', uploaded: 0, allSelected: false })
    const jobs = files.map(async (file) => {
      const media = await prepareMedia(file).catch(() => null)
      if (media) set({ uploaded: Math.min(get().uploaded + 1, room), arriving: media })
      return media
    })

    // They go on the tree while the rest are still being prepared, in the order they were picked.
    const unreadable: string[] = []
    let ready: Media[] = []
    let notAdded = 0
    const added = { image: 0, video: 0 }
    let hungAt = -Infinity
    const hangReady = () => {
      if (!ready.length) return
      if (get().vanishing) get().removeAll()
      const { slots, leftover } = addMedia(get().slots, ready)
      set({ slots })
      leftover.forEach(releaseMediaUrl)
      notAdded += leftover.length
      ready = []
      hungAt = performance.now()
    }
    for (const [i, job] of jobs.entries()) {
      const media = await job
      if (media) {
        ready.push(media)
        added[media.kind]++
      } else unreadable.push(files[i]!.name)
      if (performance.now() - hungAt >= GROUP_EVERY) hangReady()
    }
    hangReady()

    const notices: string[] = []
    if (unreadable.length) {
      notices.push(cannotOpen(unreadable))
      track('add_failed', { files: unreadable.length, format: formatOf(unreadable[0]!) })
    }
    if (notAdded) {
      notices.push(`The tree is full, ${notAdded} not added`)
      track('tree_full', { files: notAdded })
    }
    const memories = added.image + added.video - notAdded
    if (memories > 0) {
      track('add_memories', { memories, photos: added.image, videos: added.video, on_tree: get().slots.length })
    }
    set({ busy: false, expected: 0, arriving: null, notice: notices.join('. ') || get().notice })
  },

  replace: async (slot, file) => {
    const old = get().slots[slot]
    if (!old) return get().add([file])
    set({ busy: true, notice: '' })
    try {
      const next = { ...(await prepareMedia(file)), place: old.place }
      set({ slots: replaceMedia(get().slots, old.id, next), deleted: 0 })
      releaseMediaUrl(old)
      undos.push((slots) => replaceMedia(slots, next.id, old))
    } catch {
      set({ notice: cannotOpen([file.name]) })
      track('add_failed', { files: 1, format: formatOf(file.name) })
    } finally {
      set({ busy: false })
    }
  },

  remove: (slot) => {
    const media = get().slots[slot]
    if (!media) return
    releaseMediaUrl(media)
    set({ slots: removeSlot(get().slots, slot), ...atRest, deleted: get().deleted + 1 })
    undos.push((slots) => insertSlot(slots, slot, media))
  },

  selectAll: () => get().slots.length > 0 && !get().vanishing && set({ ...atRest, allSelected: true }),

  removeAll: () => {
    const all = get().slots
    if (all.length === 0) return
    all.forEach(releaseMediaUrl)
    clearTimeout(vanishTimer)
    track('delete_all', { memories: all.length })
    set({ slots: [], ...atRest, vanishing: false, deleted: get().deleted + 1 })
    undos.push((slots) => (all.length + slots.length > MAX_BALLS ? null : [...all, ...slots]))
  },

  vanishAll: () => {
    if (get().slots.length === 0 || get().vanishing) return
    set({ ...atRest, vanishing: true })
    // A timer, not the animation: it also runs in a tab nobody looks at.
    vanishTimer = setTimeout(get().removeAll, GONE_AT * 1000)
  },

  swap: (a, b) => {
    const [first, second] = [get().slots[a], get().slots[b]]
    set({ slots: swapSlots(get().slots, a, b), ...atRest, deleted: 0 })
    if (!first || !second) return
    undos.push((slots) => swapSlots(slots, indexOf(slots, first), indexOf(slots, second)))
  },

  setTitle: (id, text) => {
    const title = text.trim()
    const media = get().slots.find((item) => item.id === id)
    if (!media || (media.title ?? '') === title) return
    set({ slots: replaceMedia(get().slots, id, { ...media, title }) })
  },

  hang: (slot, place) => {
    const media = get().slots[slot]
    if (!media) return
    const move = (slots: Slots, to: Place | undefined) =>
      slots.map((item) => (item.id === media.id ? { ...item, place: to } : item))
    const others = get().slots.flatMap((item) => (item.place && item.id !== media.id ? [item.place] : []))
    const layer = layerAt(place, others, ballRadius(ballCount(get())))
    set({ slots: move(get().slots, { ...place, layer }), deleted: 0, notice: '' })
    undos.push((slots) => move(slots, media.place))
  },

  undo: () => {
    if (get().vanishing) {
      clearTimeout(vanishTimer)
      return set({ vanishing: false })
    }
    const last = undos.at(-1)
    if (!last) return
    const slots = last(get().slots)
    if (!slots) return set({ notice: 'The tree is full. Delete some photos first' })
    if (slots === get().slots && slots.length === MAX_BALLS) {
      return set({ notice: 'The tree is full. Delete a photo first' })
    }
    undos.pop()
    set({ slots, ...atRest, deleted: Math.max(0, get().deleted - 1) })
  },

  forgetDeleted: () => set({ deleted: 0 }),
  forgetUploaded: () => set({ uploaded: 0 }),
  forgetNotice: () => set({ notice: '' }),

  rest: () => set(atRest),
  setHovered: (hovered) => get().hovered !== hovered && set({ hovered }),
  setOpen: (open) => set({ open, hovered: null }),
  setSwapFrom: (swapFrom) => set({ swapFrom }),
  setDropTarget: (dropTarget) => get().dropTarget !== dropTarget && set({ dropTarget }),
  setPicking: (picking) => set({ picking }),
}))

/** How many balls hang on the tree. Those without a photo are plain. */
export const ballCount = ({ slots, expected }: OrnamentsState) => Math.max(slots.length, expected) || PLAIN_BALLS

/** Restores the last tree, then keeps saving it. Everything stays in this browser. */
export async function persistOrnaments() {
  try {
    const restored = await loadTree()
    // Anything added while storage was loading comes after.
    if (restored) useOrnaments.setState(({ slots }) => ({ slots: addMedia(restored, [...slots]).slots }))
  } catch {
    return // Storage is blocked (private mode). The tree still works, it just won't be remembered.
  }

  // Someone who deletes everything and closes the page right away finds an empty tree next time.
  const kept = ({ slots, vanishing }: OrnamentsState) => (vanishing ? NOTHING : slots)
  let stored: Slots | undefined
  let saving = false
  const keepUp = async () => {
    if (saving) return // It continues with the latest tree when this save is done.
    saving = true
    for (let next = kept(useOrnaments.getState()); next !== stored; next = kept(useOrnaments.getState())) {
      stored = next
      await saveTree(next).catch(() =>
        useOrnaments.setState({ notice: "Storage is full. New photos won't be saved" }),
      )
    }
    saving = false
  }
  void keepUp()
  useOrnaments.subscribe(() => void keepUp())
}
