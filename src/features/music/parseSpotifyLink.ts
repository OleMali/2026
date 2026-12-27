const TYPES = 'track|album|playlist|episode|show|artist'
const LINK = new RegExp(`^/(?:intl-[a-z-]+/)?(?:embed/)?(${TYPES})/([A-Za-z0-9]{22})/?$`)
const URI = new RegExp(`^spotify:(${TYPES}):([A-Za-z0-9]{22})$`)

/** Turns a Spotify link (or URI) into a URI. Returns null for anything else. */
export function parseSpotifyLink(input: string): string | null {
  const text = input.trim()
  const uri = URI.exec(text)
  if (uri) return text
  try {
    const url = new URL(text.includes('://') ? text : `https://${text}`)
    if (url.hostname !== 'open.spotify.com') return null
    const match = LINK.exec(url.pathname)
    return match ? `spotify:${match[1]}:${match[2]}` : null
  } catch {
    return null
  }
}
