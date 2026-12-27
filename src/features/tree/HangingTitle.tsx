import { useEffect, useState } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { readToken } from '@/tokens/readToken'
import { drawTitle, TITLE_AREA } from './drawTitle'
import { BALL_RADIUS } from './envelope'
import type { TreeStyle } from './styles'

/** Texture pixels per ball radius. Sharp on a big screen, and still small enough for 50 balls. */
const DETAIL = 170
/** Toward the viewer. The tree gets wider below a ball and would cut into its title. */
const FORWARD = 0.2

/** The title under a ball on the tree. Part of the scene, so balls in front cover it and the video shows it. */
export function HangingTitle({ title, treeStyle }: { title: string; treeStyle: TreeStyle }) {
  const [texture, setTexture] = useState<CanvasTexture | null>(null)

  useEffect(() => {
    let cancelled = false
    let next: CanvasTexture | undefined
    const look = { font: readToken('--font-title'), color: readToken('--fg'), background: readToken('--surface') }
    const draw = () => {
      if (cancelled) return
      const canvas = document.createElement('canvas')
      canvas.width = TITLE_AREA.width * DETAIL
      canvas.height = TITLE_AREA.height * DETAIL
      const context = canvas.getContext('2d')!
      context.scale(DETAIL, DETAIL)
      context.translate(TITLE_AREA.width / 2, 0)
      drawTitle(context, title, treeStyle.titleLayout, treeStyle.outline, look)
      next = new CanvasTexture(canvas)
      next.colorSpace = SRGBColorSpace
      next.anisotropy = 8
      setTexture(next)
    }
    // A canvas doesn't wait for fonts. Without the font, a fallback is better than nothing.
    document.fonts.load(`italic 16px ${look.font}`, title).then(draw, draw)
    return () => {
      cancelled = true
      next?.dispose()
    }
  }, [title, treeStyle])

  if (!texture) return null
  return (
    <mesh position={[0, (-TITLE_AREA.height / 2) * BALL_RADIUS, FORWARD]}>
      <planeGeometry args={[TITLE_AREA.width * BALL_RADIUS, TITLE_AREA.height * BALL_RADIUS]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  )
}
