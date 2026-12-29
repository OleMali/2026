import { useEffect, useRef, useState } from 'react'
import { track } from '@/features/analytics/analytics'
import { player } from './player'
import { loadSpotifyApi, type SpotifyController } from './spotifyApi'
import styles from './SpotifyPlayer.module.css'

/** Milliseconds at the very start of a song. By then, a song that plays has moved on. */
const REFUSED = 5000
/** Milliseconds before the end that count as the end. */
const END = 100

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
    let blocked: ReturnType<typeof setTimeout> | undefined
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
          let ended = false
          created.addListener('playback_update', ({ data: { isPaused, isBuffering, position, duration } }) => {
            clearTimeout(blocked)
            // It says so a few times, and it doesn't always say that it paused.
            const over = duration > 0 && position >= duration - END
            if (over && !ended) player.repeat()
            ended = over
            if (over) return
            if (isPaused) return player.report(false)
            if (position > 0) return player.report(true)
            if (isBuffering) return
            // Phones may refuse to play, and Spotify still says it isn't paused.
            const refused = () => {
              player.report(false)
              created.pause() // Now the next press on either play button starts it.
            }
            // Twice, so a phone that was busy for a while first hears that the song has moved on.
            blocked = setTimeout(() => (blocked = setTimeout(refused, 500)), REFUSED)
          })
        })
      })
      .catch(() => {
        if (cancelled) return
        setFailed(true)
        track('music_failed', { source: 'spotify player' })
      })

    return () => {
      cancelled = true
      clearTimeout(blocked)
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
