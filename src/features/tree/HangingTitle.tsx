import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { CanvasTexture, type Group, MathUtils, type MeshBasicMaterial, type PerspectiveCamera, SRGBColorSpace, Vector3 } from 'three'
import { readToken } from '@/tokens/readToken'
import { drawTitle, titleArea } from './drawTitle'
import { BALL_RADIUS } from './envelope'
import { stage } from './stage'
import type { TreeStyle } from './styles'
import type { VanishUniforms } from './vanish'

/** Pixels, the same on every ball. The title of the enlarged ball has this size too. */
const FONT_SIZE = 14
/** In ball radii. On phones and full trees the balls are small, and so are all their titles, or they wouldn't fit. */
const BIGGEST = 0.3
/** Texture pixels per ball radius. Sharp on a big screen, and still small enough for 100 balls. */
const DETAIL = 170
/** Toward the viewer. The tree gets wider below a ball and would cut into its title. */
const FORWARD = 0.2

const point = new Vector3()

interface HangingTitleProps {
  title: string
  treeStyle: TreeStyle
  /** 1 is a ball of BALL_RADIUS. */
  size: number
  vanish: VanishUniforms
}

/** The title under a ball on the tree. Part of the scene, so balls in front cover it and the video shows it. */
export function HangingTitle({ title, treeStyle, size, vanish }: HangingTitleProps) {
  const group = useRef<Group>(null)
  const material = useRef<MeshBasicMaterial>(null)
  /** What the picture was drawn for: the letter size in the middle of the tree, and how much further away the ball was. */
  const [drawn, setDrawn] = useState<{ middle: number; away: number } | null>(null)
  const [picture, setPicture] = useState<{ texture: CanvasTexture; area: ReturnType<typeof titleArea> } | null>(null)
  const font = drawn && drawn.middle * drawn.away

  useFrame(({ camera, size: screen }) => {
    if (material.current) material.current.opacity = Math.max(0, 1 - vanish.gone.value * 2.5)
    const { fov, position } = camera as PerspectiveCamera
    const away = (position.z - group.current!.getWorldPosition(point).z) / position.z
    const pixelsPerWorld = screen.height / (2 * Math.tan(MathUtils.degToRad(fov / 2)) * position.z)
    const middle = Math.min(BIGGEST, FONT_SIZE / (BALL_RADIUS * size * pixelsPerWorld))
    // A video has its own size. There, the titles keep the proportions they have on the page.
    if (!drawn || (!stage.frame && Math.abs(middle / drawn.middle - 1) > 0.02)) setDrawn({ middle, away })
    // Things further away look smaller. Letters don't, also while the tree turns.
    else group.current!.scale.setScalar(away / drawn.away)
  })

  useEffect(() => {
    if (!font) return
    let cancelled = false
    let texture: CanvasTexture | undefined
    const look = { font: readToken('--font-title'), color: readToken('--title-fg'), glow: readToken('--title-glow') }
    const draw = () => {
      if (cancelled) return
      const area = titleArea(treeStyle.titleLayout, font)
      const canvas = document.createElement('canvas')
      canvas.width = area.width * DETAIL
      canvas.height = (area.up + area.down) * DETAIL
      const context = canvas.getContext('2d')!
      context.scale(DETAIL, DETAIL)
      context.translate(area.width / 2, area.up)
      drawTitle(context, title, treeStyle.titleLayout, treeStyle.outline, font, look)
      texture = new CanvasTexture(canvas)
      texture.colorSpace = SRGBColorSpace
      texture.anisotropy = 8
      setPicture({ texture, area })
    }
    // A canvas doesn't wait for fonts. Without the font, a fallback is better than nothing.
    document.fonts.load(`16px ${look.font}`, title).then(draw, draw)
    return () => {
      cancelled = true
      texture?.dispose()
    }
  }, [title, treeStyle, font])

  return (
    <group ref={group}>
      {picture && (
        <mesh
          position={[0, ((picture.area.up - picture.area.down) / 2) * BALL_RADIUS, FORWARD]}
          scale={[picture.area.width * BALL_RADIUS, (picture.area.up + picture.area.down) * BALL_RADIUS, 1]}
        >
          <planeGeometry />
          <meshBasicMaterial ref={material} map={picture.texture} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      )}
    </group>
  )
}
