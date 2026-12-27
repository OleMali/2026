import { create } from 'zustand'

/** Whatever makes the sound: Spotify, or your own file. */
export interface Controller {
  play: () => void
  pause: () => void
  resume: () => void
  /** Back to the beginning. */
  restart: () => void
}

let controller: Controller | null = null
let started = false
/** Someone asked for music before the player had loaded. */
let queued = false

/** What the player reports, not what was asked for: a browser may refuse to play. */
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
  /** On the first press on the page. Until then, a browser may have refused to play. */
  playAllowed() {
    if (!usePlayer.getState().playing) started = false
    play()
  },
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
  /** After another song was loaded into the same player. */
  playLoaded() {
    started = false
    play()
  },
  /** The next player to connect starts right away. */
  playNext() {
    controller?.pause()
    controller = null
    queued = true
  },
  /** Connects a player once it is ready. Returns a function that disconnects it. */
  connect(next: Controller) {
    controller = next
    started = false
    if (queued) play()
    queued = false
    return () => {
      if (controller === next) controller = null
      started = false
      usePlayer.setState({ playing: false })
    }
  },
}
