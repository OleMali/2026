import { create } from 'zustand'

/** Whatever makes the sound: Spotify, or your own file. */
export interface Controller {
  play: () => void
  pause: () => void
  resume: () => void
  /** Back to the beginning. */
  restart: () => void
}

/** Milliseconds a player gets to start before a tap asks it again. Asking sooner would only start the loading over. */
const PATIENCE = 3000

let controller: Controller | null = null
/** This player has made sound, so it can go on where it was. */
let heard = false
let askedAt = -Infinity

interface PlayerState {
  /** On from the start. Only the record in the toolbar turns it off. Everything else that goes quiet starts again. */
  on: boolean
  /** What the player reports: a browser may stay silent until the first tap. */
  playing: boolean
}

export const usePlayer = create<PlayerState>(() => ({ on: true, playing: false }))

const isOn = () => usePlayer.getState().on

function play() {
  if (!controller) return // It starts when it connects.
  askedAt = performance.now()
  if (heard) controller.resume()
  else controller.play()
}

export const player = {
  /** For the players: whether there is sound. */
  report(playing: boolean) {
    if (playing) heard = true
    if (usePlayer.getState().playing !== playing) usePlayer.setState({ playing })
  },
  /** On the first press on the page. Until then, a browser may have refused to play. */
  playAllowed() {
    if (isOn() && !usePlayer.getState().playing) play()
  },
  /** Starts again if anything but the record stopped it, like a call or another app. */
  keepPlaying() {
    if (performance.now() - askedAt > PATIENCE) player.playAllowed()
  },
  stop() {
    usePlayer.setState({ on: false })
    controller?.pause()
  },
  /** Plays from the beginning. */
  restart() {
    usePlayer.setState({ on: true })
    if (heard) controller?.restart()
    play()
  },
  /** The song is over. It starts again, unless the record was pressed. */
  repeat() {
    if (isOn()) player.restart()
    else player.report(false)
  },
  /** After another song was loaded into the same player. */
  playLoaded() {
    usePlayer.setState({ on: true })
    heard = false
    play()
  },
  /** The next player to connect starts right away. */
  playNext() {
    controller?.pause()
    controller = null
    usePlayer.setState({ on: true })
  },
  /** Connects a player once it is ready. Returns a function that disconnects it. */
  connect(next: Controller) {
    controller = next
    heard = false
    if (isOn()) play()
    return () => {
      // The next one may have connected already.
      if (controller && controller !== next) return
      controller = null
      heard = false
      player.report(false)
    }
  },
}
