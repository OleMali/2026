import { track } from './analytics'

/** This many taps on one spot within a moment: someone expects something to happen, and it doesn't. */
const TAPS = 4
const WITHIN = 1500
const NEAR = 30

export interface Tap {
  x: number
  y: number
  at: number
}

/** The taps that still count, with the new one. Four or more of them are a sign of frustration. */
export const addTap = (taps: Tap[], tap: Tap): Tap[] => [
  ...taps.filter(({ x, y, at }) => tap.at - at < WITHIN && Math.hypot(tap.x - x, tap.y - y) < NEAR),
  tap,
]

/** Only the names of our own buttons. Other labels can have someone's words in them. */
function placeOf(target: EventTarget | null) {
  if (!(target instanceof Element)) return 'page'
  if (target.closest('canvas')) return 'tree'
  if (target.closest('[role="dialog"], [role="alertdialog"]')) return 'window'
  const button = target.closest('[aria-label="Tree options"] button')
  return button?.getAttribute('aria-label') ?? 'page'
}

/** Notices where the page lets people down. Returns a function that stops it. */
export function watchTrouble() {
  let taps: Tap[] = []
  const onTap = (event: PointerEvent) => {
    taps = addTap(taps, { x: event.clientX, y: event.clientY, at: event.timeStamp })
    if (taps.length === TAPS) track('rage_tap', { place: placeOf(event.target) })
  }
  // The kind of error, not its message: a message can have a file name in it.
  const report = (error: unknown) => track('app_error', { reason: error instanceof Error ? error.name : 'unknown' })
  const onError = (event: ErrorEvent) => report(event.error)
  const onRejection = (event: PromiseRejectionEvent) => report(event.reason)
  window.addEventListener('pointerup', onTap, true)
  window.addEventListener('error', onError)
  window.addEventListener('unhandledrejection', onRejection)
  return () => {
    window.removeEventListener('pointerup', onTap, true)
    window.removeEventListener('error', onError)
    window.removeEventListener('unhandledrejection', onRejection)
  }
}
