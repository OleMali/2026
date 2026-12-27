/** The resolved value of a CSS token, for code that can't use var(), like three.js. */
export const readToken = (name: `--${string}`) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim()
