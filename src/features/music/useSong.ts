import { useEffect, useState } from 'react'

export interface Song {
  title: string
  cover?: string
}

const songs = new Map<string, Song>()

/** The title and cover of a Spotify link. Public information, so nobody has to log in. */
export function useSong(uri: string): Song | null {
  const [loaded, setLoaded] = useState<{ uri: string; song: Song } | null>(null)

  useEffect(() => {
    if (songs.has(uri)) return
    const request = new AbortController()
    fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(uri)}`, { signal: request.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error('Unknown song'))))
      .then(({ title, thumbnail_url: cover }: { title: string; thumbnail_url?: string }) => {
        const song = { title, cover }
        songs.set(uri, song)
        setLoaded({ uri, song })
      })
      .catch(() => {}) // Offline or blocked. The chip still works without a title.
    return () => request.abort()
  }, [uri])

  return songs.get(uri) ?? (loaded?.uri === uri ? loaded.song : null)
}
