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
/** Only the record in the toolbar changes it. Everything else that goes quiet starts again. */
let wanted = true
/** This player has made sound, so it can go on where it was. */
let heard = false
let askedAt = -Infinity

/** What the player reports, not what was asked for: a browser may refuse to play. */
export const usePlayer = create<{ playing: boolean }>(() => ({ playing: false }))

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
    if (wanted && !usePlayer.getState().playing) play()
  },
  /** Starts again if anything but the record stopped it, like a call or another app. */
  keepPlaying() {
    if (performance.now() - askedAt > PATIENCE) player.playAllowed()
  },
  stop() {
    wanted = false
    controller?.pause()
  },
  /** Plays from the beginning. */
  restart() {
    wanted = true
    if (heard) controller?.restart()
    play()
  },
  /** The song is over. It starts again, unless the record was pressed. */
  repeat() {
    if (wanted) player.restart()
    else player.report(false)
  },
  /** After another song was loaded into the same player. */
  playLoaded() {
    wanted = true
    heard = false
    play()
  },
  /** The next player to connect starts right away. */
  playNext() {
    controller?.pause()
    controller = null
    wanted = true
  },
  /** Connects a player once it is ready. Returns a function that disconnects it. */
  connect(next: Controller) {
    controller = next
    heard = false
    if (wanted) play()
    return () => {
      // The next one may have connected already.
      if (controller && controller !== next) return
      controller = null
      heard = false
      player.report(false)
    }
  },
}
