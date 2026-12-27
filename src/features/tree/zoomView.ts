interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** The part of the page the canvas draws. `zoom` 1 is all of it. */
export interface View {
  x: number
  y: number
  zoom: number
}

export const WHOLE: View = { x: 0, y: 0, zoom: 1 }

/** Drawn around what is visible, so panning a little doesn't run into an empty edge. */
const MARGIN = 1.25

/** The area to draw for what is visible after zooming in. Same proportions as the page, and inside it. */
export function viewFor(visible: Box, page: { width: number; height: number }): View {
  const zoom = Math.min(page.width / visible.width, page.height / visible.height) / MARGIN
  if (zoom <= 1) return WHOLE
  const [width, height] = [page.width / zoom, page.height / zoom]
  const place = (start: number, length: number, size: number, limit: number) =>
    Math.min(Math.max(start + (length - size) / 2, 0), limit - size)
  return {
    x: place(visible.x, visible.width, width, page.width),
    y: place(visible.y, visible.height, height, page.height),
    zoom,
  }
}

export const covers = (view: View, visible: Box, page: { width: number; height: number }) =>
  view.x <= visible.x + 1 &&
  view.y <= visible.y + 1 &&
  view.x + page.width / view.zoom >= visible.x + visible.width - 1 &&
  view.y + page.height / view.zoom >= visible.y + visible.height - 1
