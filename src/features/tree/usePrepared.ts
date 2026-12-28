import { useThree } from '@react-three/fiber'
import { type RefObject, useEffect } from 'react'
import type { Object3D } from 'three'

/** Compiles the shaders of something hidden ahead of time, so the scene doesn't stop when it shows up. */
export function usePrepared(object: RefObject<Object3D | null>) {
  const get = useThree((state) => state.get)
  useEffect(() => {
    const { gl, camera, scene } = get()
    void gl.compileAsync(object.current!, camera, scene)
  }, [get, object])
}
