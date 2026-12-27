import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { MathUtils, type PerspectiveCamera } from 'three'
import { useReducedMotion } from '@/lib/useReducedMotion'
import { stage } from './stage'
import { covers, unzoom, viewFor, WHOLE, zoomAt } from './zoomView'

/** Seconds without movement before the visible part is redrawn. */
const SETTLE = 0.15

/**
 * There are two zooms. A pinch on the tree moves the camera closer, so it is always sharp.
 * Zooming the page itself only enlarges pixels that are already drawn. So once the zoom settles, the canvas
 * shrinks to the visible part of the page and spends all its pixels there. It costs nothing extra.
 */
export function useSharpZoom() {
  const reduced = useReducedMotion()
  const last = useRef({ key: '', still: 0, applied: '' })

  useFrame(({ camera, gl, size }, delta) => {
    if (stage.zoomingOut) {
      const middle = { x: size.width / 2, y: size.height / 2 }
      const zoom = MathUtils.damp(stage.pinch.zoom, 1, reduced ? 1000 : 9, delta)
      stage.zoomingOut = zoom > 1.005
      stage.pinch = stage.zoomingOut ? zoomAt(stage.pinch, middle, middle, zoom, size) : WHOLE
    }
    if (stage.zoomingOut) stage.glide = null
    if (stage.glide && !stage.dragging) {
      const { x, y } = stage.glide
      stage.pinch = zoomAt(stage.pinch, { x: 0, y: 0 }, { x: x * delta, y: y * delta }, stage.pinch.zoom, size)
      stage.glide = Math.hypot(x, y) < 10 ? null : { x: MathUtils.damp(x, 0, 4, delta), y: MathUtils.damp(y, 0, 4, delta) }
    }
    const viewport = window.visualViewport
    if (!viewport) return
    const visible = { x: viewport.offsetLeft, y: viewport.offsetTop, width: viewport.width, height: viewport.height }
    const state = last.current
    const key = Object.values(visible).join()
    state.still = key === state.key ? state.still + delta : 0
    state.key = key

    // A film always shows the whole tree.
    if (viewport.scale <= 1 || stage.frame) stage.view = WHOLE
    else if (state.still > SETTLE) stage.view = viewFor(visible, size)
    else if (!covers(stage.view, visible, size)) stage.view = WHOLE

    const { x, y, zoom } = stage.view
    const pinch = stage.frame ? WHOLE : stage.pinch
    const applied = [x, y, zoom, ...Object.values(pinch), size.width, size.height].join()
    if (applied === state.applied) return
    state.applied = applied
    document.documentElement.toggleAttribute('data-zoomed', pinch.zoom > 1) // The page hides its words.
    // Both change right before the same frame is drawn, so nothing jumps.
    const { style } = gl.domElement
    style.transformOrigin = '0 0'
    style.transform = zoom === 1 ? '' : `translate(${x}px, ${y}px) scale(${1 / zoom})`
    const perspective = camera as PerspectiveCamera
    const total = zoom * pinch.zoom
    const corner = unzoom({ x, y }, pinch)
    if (total === 1) perspective.clearViewOffset()
    else perspective.setViewOffset(size.width, size.height, corner.x, corner.y, size.width / total, size.height / total)
  }, -1)
}
