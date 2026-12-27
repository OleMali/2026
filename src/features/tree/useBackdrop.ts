import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { HalfFloatType, LinearMipmapLinearFilter, type Object3D, Vector2, WebGLRenderTarget } from 'three'

/** It gets blurred anyway, so a small picture is enough. */
const SCALE = 1 / 3

/** What the glass titles on the tree see behind them. Shared by all of them. */
export const backdrop = { value: null as WebGLRenderTarget['texture'] | null }

/** Marks what must not show up behind glass, like the glass itself. */
export const BEHIND_GLASS = { hideBehindGlass: true }

/** Draws the scene without its titles, right before the scene itself is drawn. */
export function useBackdrop() {
  const scene = useThree((state) => state.scene)
  useEffect(() => {
    const target = new WebGLRenderTarget(1, 1, {
      type: HalfFloatType,
      generateMipmaps: true,
      minFilter: LinearMipmapLinearFilter,
    })
    const size = new Vector2()
    let drawing = false
    backdrop.value = target.texture

    scene.onBeforeRender = (gl, _scene, camera) => {
      if (drawing) return
      const hidden: Object3D[] = []
      let glass = false
      scene.traverseVisible((object) => {
        glass ||= object.userData.hideBehindGlass === true
        // Points have their size in pixels, so they would be too big in a small picture.
        if (object.userData.hideBehindGlass || 'isPoints' in object) hidden.push(object)
      })
      if (!glass) return

      gl.getDrawingBufferSize(size).multiplyScalar(SCALE).ceil()
      if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y)
      const before = gl.getRenderTarget()
      drawing = true
      for (const object of hidden) object.visible = false
      gl.setRenderTarget(target)
      gl.render(scene, camera)
      gl.setRenderTarget(before)
      for (const object of hidden) object.visible = true
      drawing = false
    }
    return () => {
      scene.onBeforeRender = () => {}
      backdrop.value = null
      target.dispose()
    }
  }, [scene])
}
