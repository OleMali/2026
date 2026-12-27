import { useEffect, useState } from 'react'
import { CanvasTexture } from 'three'
import { readToken } from '@/tokens/readToken'
import { drawTitle, TITLE_AREA } from './drawTitle'
import { BALL_RADIUS } from './envelope'
import type { TreeStyle } from './styles'
import { TitleGlass } from './TitleGlass'
import { BEHIND_GLASS } from './useBackdrop'

/** Texture pixels per ball radius. Sharp on a big screen, and still small enough for 50 balls. */
const DETAIL = 170
/** Toward the viewer. The tree gets wider below a ball and would cut into its title. */
const FORWARD = 0.2
const HEIGHT = TITLE_AREA.up + TITLE_AREA.down

/** The title under a ball on the tree. Part of the scene, so balls in front cover it and the video shows it. */
export function HangingTitle({ title, treeStyle }: { title: string; treeStyle: TreeStyle }) {
  const [texture, setTexture] = useState<CanvasTexture | null>(null)

  useEffect(() => {
    let cancelled = false
    let next: CanvasTexture | undefined
    const font = readToken('--font-title')
    const draw = () => {
      if (cancelled) return
      const canvas = document.createElement('canvas')
      canvas.width = TITLE_AREA.width * DETAIL
      canvas.height = HEIGHT * DETAIL
      const context = canvas.getContext('2d')!
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.scale(DETAIL, DETAIL)
      context.translate(TITLE_AREA.width / 2, TITLE_AREA.up)
      drawTitle(context, title, treeStyle.titleLayout, treeStyle.outline, font)
      next = new CanvasTexture(canvas)
      next.anisotropy = 8
      setTexture(next)
    }
    // A canvas doesn't wait for fonts. Without the font, a fallback is better than nothing.
    document.fonts.load(`16px ${font}`, title).then(draw, draw)
    return () => {
      cancelled = true
      next?.dispose()
    }
  }, [title, treeStyle])

  if (!texture) return null
  return (
    <mesh position={[0, ((TITLE_AREA.up - TITLE_AREA.down) / 2) * BALL_RADIUS, FORWARD]} userData={BEHIND_GLASS}>
      <planeGeometry args={[TITLE_AREA.width * BALL_RADIUS, HEIGHT * BALL_RADIUS]} />
      <TitleGlass title={texture} />
    </mesh>
  )
}
