import { useMemo } from 'react'
import { Color } from 'three'
import { readToken } from '@/tokens/readToken'
import { TREE } from './envelope'
import { BURN, WAVE } from './vanishTiming'

export * from './vanishTiming'

/** Seconds since Delete all. Negative while nothing vanishes. Advanced once per frame by the scene. */
export const vanishClock = { time: -1 }

/** When the wave reaches this height, in seconds. */
export const waveAt = (y: number) => Math.min(1, Math.max(0, (y - TREE.base) / (TREE.height - TREE.base))) * WAVE

/** How much of a ball is gone, from 0 to 1. */
export const burned = (age: number) => Math.min(1, Math.max(0, age / BURN))

const PIXELS = 0.0475 // Half a pixel of the outline in Pixel, in texture units.

/** Shared by everything that belongs to one ball, so it all disappears together. */
export function useVanishUniforms(slot: number, pixelated = false) {
  return useMemo(
    () => ({
      gone: { value: 0 },
      age: { value: 0 },
      seed: { value: slot * 7.31 },
      pixels: { value: pixelated ? PIXELS : 0 },
      light: { value: new Color(readToken('--scene-light')) },
    }),
    [slot, pixelated],
  )
}

export type VanishUniforms = ReturnType<typeof useVanishUniforms>

/** `burnsAt` says when a spot of the photo burns, from 0 to 1. The photo, its rim, and its dust all ask the same function. */
export const burnShader = /* glsl */ `
  uniform float seed;
  uniform float pixels;
  float random(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(random(cell), random(cell + vec2(1.0, 0.0)), f.x),
      mix(random(cell + vec2(0.0, 1.0)), random(cell + 1.0), f.x),
      f.y
    );
  }
  float burnsAt(vec2 spot) {
    if (pixels > 0.0) spot = 0.5 + (floor((spot - 0.5) / pixels) + 0.5) * pixels;
    float cloud = noise(spot * 6.0 + seed) * 0.7 + noise(spot * 18.0 + seed) * 0.3;
    return cloud * 0.6 + spot.y * 0.4;
  }
`

/** Cuts away what has burned, and gives the edge of the hole a little light. */
export const burnAwayShader = /* glsl */ `
  uniform float gone;
  uniform vec3 light;
  vec3 burnAway(vec3 color, vec2 spot) {
    if (gone <= 0.0) return color;
    float left = burnsAt(spot) - gone;
    if (left < 0.0) discard;
    return mix(color, light, smoothstep(0.08, 0.0, left) * 0.35);
  }
`
