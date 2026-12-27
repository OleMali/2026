import type { ComponentType } from 'react'
import type { TitleLayout } from '../ballPose'
import { foil } from './foil'
import { geo } from './geo'
import { kilim } from './kilim'
import type { Outline } from './outlines'
import { pixel } from './pixel'

export interface TreeStyle {
  /** Also the name of its block in tokens/themes.css. */
  value: string
  label: string
  Tree: ComponentType
  /** The shape of every ball, with a photo or without. */
  outline: Outline
  /** How the title of an enlarged ball runs. */
  titleLayout: TitleLayout
  /** The look of a ball with no photo in it. */
  BallMaterial: ComponentType<{ slot: number }>
  /** An image URL for the toolbar. */
  swatch: () => string
  /** Square snowflakes. */
  pixelated?: boolean
}

/** In toolbar order. To add a style: build it inside the envelope (see ../envelope.ts), theme it, and add it here. */
export const treeStyles = [foil, kilim, pixel, geo] as const satisfies readonly TreeStyle[]

export type TreeStyleValue = (typeof treeStyles)[number]['value']
