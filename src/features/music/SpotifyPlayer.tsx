import { useEffect, useRef, useState } from 'react'
import { player, usePlayer } from './player'
import { loadSpotifyApi, type SpotifyController } from './spotifyApi'
import styles from './SpotifyPlayer.module.css'

export interface SpotifyPlayerProps {
  uri: string
}

export function SpotifyPlayer({ uri }: SpotifyPlayerProps) {
  const host = useRef<HTMLDivElement>(null)
  const controller = useRef<SpotifyController | null>(null)
  const latestUri = useRef(uri)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    let disconnect: (() => void) | undefined
    // Spotify replaces the element it gets, so give it one React doesn't own.
    const container = host.current!
    const mount = document.createElement('div')
    container.append(mount)

    loadSpotifyApi()
      .then((api) => {
        if (cancelled) return
        api.createController(mount, { uri: latestUri.current, width: '100%', height: 80 }, (created) => {
          if (cancelled) return created.destroy()
          controller.current = created
          created.addListener('ready', () => {
            disconnect ??= player.connect(created)
          })
          created.addListener('playback_update', ({ data }) => usePlayer.setState({ playing: !data.isPaused }))
        })
      })
      .catch(() => !cancelled && setFailed(true))

    return () => {
      cancelled = true
      disconnect?.()
      controller.current?.destroy()
      controller.current = null
      container.replaceChildren()
    }
  }, [])

  useEffect(() => {
    if (latestUri.current === uri) return
    latestUri.current = uri
    controller.current?.loadUri(uri)
    player.playLoaded()
  }, [uri])

  return (
    <>
      <div ref={host} className={styles.player} />
      {failed && <p role="alert">Spotify didn't load. Check your connection or ad blocker.</p>}
    </>
  )
}
