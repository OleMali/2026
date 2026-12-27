import { useEffect, useRef, useState } from 'react'
import { player, usePlayer } from './player'
import { loadSpotifyApi, type SpotifyController } from './spotifyApi'
import styles from './SpotifyPlayer.module.css'

export interface SpotifyPlayerProps {
  uri: string
}

/**
 * Starts on the first tap or key press anywhere on the page.
 * Browsers don't allow sound before that, and there is no way around it.
 */
export function SpotifyPlayer({ uri }: SpotifyPlayerProps) {
  const host = useRef<HTMLDivElement>(null)
  const latestUri = useRef(uri)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    let created: SpotifyController | undefined
    let disconnect: (() => void) | undefined
    // Spotify replaces the element it gets, so give it one React doesn't own.
    const container = host.current!
    const mount = document.createElement('div')
    container.append(mount)

    // Not pointerdown: on touch screens only the end of a tap counts as permission to play.
    const events = ['pointerup', 'keydown'] as const
    const stopWaiting = () => events.forEach((name) => window.removeEventListener(name, onInteract))
    const onInteract = () => {
      stopWaiting()
      player.play()
    }
    events.forEach((name) => window.addEventListener(name, onInteract))

    loadSpotifyApi()
      .then((api) => {
        if (cancelled) return
        api.createController(mount, { uri: latestUri.current, width: '100%', height: 80 }, (controller) => {
          if (cancelled) return controller.destroy()
          created = controller
          controller.addListener('ready', () => {
            disconnect ??= player.connect(controller)
          })
          controller.addListener('playback_update', ({ data }) => usePlayer.setState({ playing: !data.isPaused }))
        })
      })
      .catch(() => !cancelled && setFailed(true))

    return () => {
      cancelled = true
      stopWaiting()
      disconnect?.()
      created?.destroy()
      container.replaceChildren()
    }
  }, [])

  useEffect(() => {
    if (latestUri.current === uri) return
    latestUri.current = uri
    player.load(uri)
  }, [uri])

  return (
    <>
      <div ref={host} className={styles.player} />
      {failed && <p role="alert">Spotify didn't load. Check your connection or ad blocker.</p>}
    </>
  )
}
