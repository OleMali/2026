/** iPhones and iPads, in any browser. iPads say they are Macs. */
export const isAppleTouch = () =>
  /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
