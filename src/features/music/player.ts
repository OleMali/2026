import { create } from 'zustand'
import type { SpotifyController } from './spotifyApi'

let controller: SpotifyController | null = null
let started = false
/** Someone asked for music before Spotify had loaded. */
let queued = false

/** What Spotify reports, not what was asked for: a browser may refuse to play. */
export const usePlayer = create<{ playing: boolean }>(() => ({ playing: false }))

function play() {
  if (!controller) {
    queued = true
    return
  }
  if (started) controller.resume()
  else controller.play()
  started = true
}

export const player = {
  play,
  stop() {
    queued = false
    controller?.pause()
  },
  /** Plays from the beginning. */
  restart() {
    if (controller && started) {
      controller.restart()
      controller.resume()
    } else play()
  },
  load(uri: string) {
    controller?.loadUri(uri)
    started = false
    play()
  },
  /** Connects the embedded player once it is ready. Returns a function that disconnects it. */
  connect(next: SpotifyController) {
    controller = next
    if (queued) play()
    queued = false
    return () => {
      controller = null
      started = false
      usePlayer.setState({ playing: false })
    }
  },
}
