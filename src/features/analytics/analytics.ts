import { create } from 'zustand'

/** The words Google Analytics gets. Never a title, a file name, or anything from a photo. */
type Details = Record<string, string | number | boolean>
type Answer = 'yes' | 'no'

declare global {
  interface Window {
    dataLayer?: unknown[]
  }
}

const STORAGE_KEY = 'my-2026:cookies'

interface Settings {
  /** From Google Analytics: "G-" and ten letters or digits. */
  id: string
  /** Counts only here, so copies of this project and your own computer don't end up in the numbers. */
  host: string
}

interface AnalyticsState {
  /** Without an ID there is nothing to ask about. */
  enabled: boolean
  /** null until someone answers. */
  answer: Answer | null
}

export const useAnalytics = create<AnalyticsState>(() => ({ enabled: false, answer: null }))

let settings: Settings | null = null
let loaded = false

const isCounting = () => settings !== null && useAnalytics.getState().answer === 'yes'

// Google's script reads the arguments object itself. An array does nothing.
function gtag(..._: unknown[]) {
  ;(window.dataLayer ??= []).push(arguments)
}

const permission = (analytics: 'granted' | 'denied') => ({
  analytics_storage: analytics,
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
})

/** Google hears nothing at all before a yes, not even that the page was opened. */
function load({ id }: Settings) {
  Object.assign(window, { [`ga-disable-${id}`]: false })
  if (loaded) return gtag('consent', 'update', permission('granted'))
  loaded = true
  gtag('consent', 'default', permission('granted'))
  gtag('js', new Date())
  gtag('config', id, { allow_google_signals: false, allow_ad_personalization_signals: false })
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`
  document.head.append(script)
}

function unload({ id }: Settings) {
  if (loaded) gtag('consent', 'update', permission('denied'))
  Object.assign(window, { [`ga-disable-${id}`]: true })
  for (const cookie of document.cookie.split('; ')) {
    const name = cookie.split('=')[0]!
    if (!name.startsWith('_ga')) continue
    for (const domain of ['', `; domain=${location.hostname}`]) document.cookie = `${name}=; path=/; max-age=0${domain}`
  }
}

/** Reads the last answer. Call it once, before the page shows. */
export function startAnalytics(next: Settings) {
  if (!next.id || (location.hostname !== next.host && !import.meta.env.DEV)) return
  settings = next
  let saved: string | null = null
  try {
    saved = localStorage.getItem(STORAGE_KEY)
  } catch {} // Storage is blocked, so it asks every time.
  const answer = saved === 'yes' || saved === 'no' ? saved : null
  useAnalytics.setState({ enabled: true, answer })
  if (answer === 'yes' && !import.meta.env.DEV) load(next)
}

export function answerCookies(answer: Answer) {
  if (!settings) return
  try {
    localStorage.setItem(STORAGE_KEY, answer)
  } catch {}
  useAnalytics.setState({ answer })
  if (import.meta.env.DEV) return
  if (answer === 'yes') load(settings)
  else unload(settings)
}

/** Shows the question again. Until there is a new answer, nothing is counted. */
export function askAgain() {
  if (!settings) return
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {}
  useAnalytics.setState({ answer: null })
  if (!import.meta.env.DEV) unload(settings)
}

/** Counts something people did. Does nothing without their yes. During development it only writes to the console. */
export function track(event: string, details: Details = {}) {
  if (!isCounting()) return
  if (import.meta.env.DEV) return console.info('[analytics]', event, JSON.stringify(details))
  gtag('event', event, details)
}
