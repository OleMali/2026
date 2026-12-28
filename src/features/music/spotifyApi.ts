import type { Controller } from './player'

// https://developer.spotify.com/documentation/embeds/references/iframe-api
const SCRIPT = 'https://open.spotify.com/embed/iframe-api/v1'

export interface SpotifyController extends Controller {
  loadUri: (uri: string) => void
  destroy: () => void
  addListener: (event: 'ready' | 'playback_update', listener: (event: { data: { isPaused: boolean; position: number } }) => void) => void
}

export interface SpotifyApi {
  createController: (
    element: HTMLElement,
    options: { uri: string; width: string; height: number },
    onCreated: (controller: SpotifyController) => void,
  ) => void
}

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: SpotifyApi) => void
  }
}

let api: Promise<SpotifyApi> | undefined

export function loadSpotifyApi(): Promise<SpotifyApi> {
  api ??= new Promise((resolve, reject) => {
    window.onSpotifyIframeApiReady = resolve
    const script = document.createElement('script')
    script.src = SCRIPT
    script.async = true
    script.onerror = () => reject(new Error('Spotify is blocked or offline'))
    document.head.append(script)
  })
  return api
}
