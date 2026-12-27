import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { PerspectiveCamera } from 'three'
import { stage } from './stage'
import { covers, viewFor, WHOLE } from './zoomView'

/** Seconds without movement before the visible part is redrawn. */
const SETTLE = 0.15

/**
 * Pinching to zoom only enlarges pixels that are already drawn. So once the zoom settles, the canvas
 * shrinks to the visible part of the page and spends all its pixels there. It costs nothing extra.
 */
export function useSharpZoom() {
  const last = useRef({ key: '', still: 0, applied: '' })

  useFrame(({ camera, gl, size }, delta) => {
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
    const applied = [x, y, zoom, size.width, size.height].join()
    if (applied === state.applied) return
    state.applied = applied
    // Both change right before the same frame is drawn, so nothing jumps.
    const { style } = gl.domElement
    style.transformOrigin = '0 0'
    style.transform = zoom === 1 ? '' : `translate(${x}px, ${y}px) scale(${1 / zoom})`
    const perspective = camera as PerspectiveCamera
    if (zoom === 1) perspective.clearViewOffset()
    else perspective.setViewOffset(size.width, size.height, x, y, size.width / zoom, size.height / zoom)
  }, -1)
}
