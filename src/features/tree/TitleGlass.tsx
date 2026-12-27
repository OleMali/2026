import { useMemo } from 'react'
import { Color, type Texture, Vector3 } from 'three'
import { readToken } from '@/tokens/readToken'
import { TITLE_AREA } from './drawTitle'
import { BALL_RADIUS } from './envelope'
import { backdrop } from './useBackdrop'

const vertexShader = /* glsl */ `
  varying vec2 place;
  varying vec4 clip;
  varying vec2 radius;
  void main() {
    place = uv;
    clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    // The radius of the ball as a part of the screen, so the blur grows with the ball.
    float size = length(modelMatrix[1].xyz) * ${BALL_RADIUS.toFixed(4)};
    radius = 0.5 * size * vec2(projectionMatrix[0][0], projectionMatrix[1][1]) / clip.w;
    gl_Position = clip;
  }
`

const fragmentShader = /* glsl */ `
  uniform sampler2D title;
  uniform sampler2D backdrop;
  uniform vec3 color;
  uniform vec3 surface;
  uniform bool solid;
  varying vec2 place;
  varying vec4 clip;
  varying vec2 radius;

  const vec2 AREA = vec2(${TITLE_AREA.width.toFixed(2)}, ${(TITLE_AREA.up + TITLE_AREA.down).toFixed(2)});
  const float BLUR = 0.16;
  const float BEND = 0.3;
  const int SAMPLES = 20;

  float rise(vec2 offset) {
    return texture2D(title, place + offset / AREA).g;
  }

  void main() {
    // Red is the letters, green rises from the edge of the glass inward, blue is the glass.
    vec3 shape = texture2D(title, place).rgb;
    if (shape.b < 0.01) discard;

    float edge = 1.0 - shape.g;
    vec2 inward = vec2(rise(vec2(0.02, 0.0)) - rise(vec2(-0.02, 0.0)), rise(vec2(0.0, 0.02)) - rise(vec2(0.0, -0.02)));
    inward /= max(length(inward), 0.05);

    // The edge bends what is behind it, like a lens.
    vec2 center = clip.xy / clip.w * 0.5 + 0.5 - inward * edge * edge * BEND * radius;
    float detail = log2(max(1.0, BLUR * 0.5 * radius.y * float(textureSize(backdrop, 0).y)));
    vec3 behind = vec3(0.0);
    for (int i = 0; i < SAMPLES; i++) {
      float angle = float(i) * 2.39996;
      float far = sqrt((float(i) + 0.5) / float(SAMPLES));
      behind += textureLod(backdrop, center + vec2(cos(angle), sin(angle)) * far * BLUR * radius, detail).rgb;
    }
    behind = sRGBTransferOETF(vec4(behind / float(SAMPLES), 1.0)).rgb;

    // More tint where it is bright behind the glass, or the letters would get lost.
    float light = dot(behind, vec3(0.299, 0.587, 0.114));
    behind = mix(vec3(light), behind, 1.4);
    vec3 glass = mix(behind, surface, solid ? 1.0 : mix(0.4, 0.72, smoothstep(0.15, 0.7, light)));

    // A thin rim, brightest where the light comes from above.
    float rim = smoothstep(0.3, 0.0, shape.g) * (0.16 + 0.34 * max(0.0, -inward.y));
    glass = mix(clamp(glass, 0.0, 1.0), vec3(1.0), rim);

    gl_FragColor = vec4(mix(glass, color, shape.r), shape.b);
  }
`

// The shader mixes colors the way CSS does, so they stay as they are written.
const cssColor = (token: `--${string}`) => {
  const { r, g, b } = new Color(readToken(token)).convertLinearToSRGB()
  return new Vector3(r, g, b)
}

/** Liquid glass with letters on it. The browser's own glass can't be used inside the scene. */
export function TitleGlass({ title }: { title: Texture }) {
  const uniforms = useMemo(
    () => ({
      title: { value: title },
      backdrop,
      color: { value: cssColor('--fg') },
      surface: { value: cssColor('--surface') },
      solid: { value: matchMedia('(prefers-reduced-transparency: reduce), (prefers-contrast: more)').matches },
    }),
    [title],
  )
  return <shaderMaterial key={title.uuid} args={[{ uniforms, vertexShader, fragmentShader }]} transparent depthWrite={false} />
}
