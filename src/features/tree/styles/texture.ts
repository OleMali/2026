import { DataTexture, LinearFilter, LinearMipmapLinearFilter, NearestFilter, RepeatWrapping, SRGBColorSpace } from 'three'

export type Draw = (context: CanvasRenderingContext2D, width: number, height: number) => void

const canvases = new Map<string, HTMLCanvasElement>()
const textures = new Map<string, DataTexture>()

/** Drawn once per key and kept, so switching styles back and forth is instant. */
function paint(key: string, draw: Draw, width: number, height: number) {
  let canvas = canvases.get(key)
  if (!canvas) {
    canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    // Kept in normal memory, because it is read back right away.
    draw(canvas.getContext('2d', { willReadFrequently: true })!, width, height)
    canvases.set(key, canvas)
  }
  return canvas
}

interface TextureOptions {
  width?: number
  height?: number
  repeat?: [number, number]
  sharp?: boolean
}

export function drawnTexture(
  key: string,
  draw: Draw,
  { width = 256, height = 256, repeat = [1, 1], sharp = false }: TextureOptions = {},
) {
  const id = `${key}/${repeat.join('x')}`
  let texture = textures.get(id)
  if (!texture) {
    // The pixels themselves, not the canvas: a phone may empty a canvas before the GPU gets it, and the tree turns black.
    const canvas = paint(key, draw, width, height)
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
    texture = new DataTexture(data, canvas.width, canvas.height)
    texture.flipY = true
    texture.generateMipmaps = true
    texture.minFilter = LinearMipmapLinearFilter
    texture.magFilter = LinearFilter
    texture.needsUpdate = true
    texture.colorSpace = SRGBColorSpace
    texture.wrapS = texture.wrapT = RepeatWrapping
    texture.repeat.set(...repeat)
    texture.anisotropy = 8
    if (sharp) texture.magFilter = NearestFilter
    textures.set(id, texture)
  }
  return texture
}

export const drawnImage = (key: string, draw: Draw) => paint(key, draw, 256, 256).toDataURL()
