import { CanvasTexture, NearestFilter, RepeatWrapping, SRGBColorSpace } from 'three'

export type Draw = (context: CanvasRenderingContext2D, width: number, height: number) => void

const canvases = new Map<string, HTMLCanvasElement>()
const textures = new Map<string, CanvasTexture>()

/** Drawn once per key and kept, so switching styles back and forth is instant. */
function paint(key: string, draw: Draw, width: number, height: number) {
  let canvas = canvases.get(key)
  if (!canvas) {
    canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    draw(canvas.getContext('2d')!, width, height)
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
    texture = new CanvasTexture(paint(key, draw, width, height))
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
