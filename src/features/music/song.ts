import { del, get, set as save } from 'idb-keyval'
import { create } from 'zustand'
import { decodeSong } from './decodeSong'

const STORAGE_KEY = 'my-2026:song'
/** Minutes. The whole song is unpacked to cut a piece for the video, and phones run out of memory on long ones. */
const LONGEST = 10

/** Your own audio file. It plays instead of Spotify, and unlike Spotify it can go into the video. */
export interface Song {
  id: string
  name: string
  blob: Blob
}

/** undefined while it is being read from storage. */
export const useSong = create<{ song: Song | null | undefined }>(() => ({ song: undefined }))

export function setSong(song: Song | null) {
  useSong.setState({ song })
  // Storage may be full or blocked. The song still plays, it just won't be remembered.
  void (song ? save(STORAGE_KEY, song) : del(STORAGE_KEY)).catch(() => {})
}

export async function restoreSong() {
  const saved = await get<Song>(STORAGE_KEY).catch(() => undefined)
  if (useSong.getState().song === undefined) useSong.setState({ song: saved ?? null })
}

const secondsOf = (blob: Blob) =>
  new Promise<number>((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const audio = new Audio()
    audio.preload = 'metadata'
    audio.onloadedmetadata = () => {
      URL.revokeObjectURL(url)
      resolve(audio.duration)
    }
    audio.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Not a song'))
    }
    audio.src = url
  })

/** Checks that this browser can play the file and put it in a video. Throws a message to show if not. */
export async function openSong(file: File): Promise<Song> {
  const unreadable = `This browser can't open ${file.name}.`
  const seconds = await secondsOf(file).catch(() => {
    throw new Error(unreadable)
  })
  if (seconds > LONGEST * 60) throw new Error(`Choose a song shorter than ${LONGEST} minutes.`)
  await decodeSong(file, 1).catch(() => {
    throw new Error(unreadable)
  })
  return { id: crypto.randomUUID(), name: file.name.replace(/\.[^.]+$/, ''), blob: file }
}
