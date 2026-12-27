// All icons are Phosphor, bold: https://phosphoricons.com. It has no Bluesky logo, so that one is from https://simpleicons.org. Drop an .svg into src/assets/icons and it is available here and in the library.
// The files are in this repo and bundled at build time, so inlining them is safe.
const files = import.meta.glob<string>('/src/assets/icons/*.svg', {
  eager: true,
  query: '?raw',
  import: 'default',
})

export type IconName = string

export const icons: Record<IconName, string> = Object.fromEntries(
  Object.entries(files).map(([path, svg]) => [path.split('/').pop()!.replace('.svg', ''), svg]),
)
