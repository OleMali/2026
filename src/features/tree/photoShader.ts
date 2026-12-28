import type { Texture, VideoTexture } from 'three'

/** For shaders that show a photo or a video. */
export function photoUniforms(photo: Texture) {
  photo.updateMatrix() // Videos are cropped with it.
  return {
    photo: { value: photo },
    crop: { value: photo.matrix },
    isVideo: { value: (photo as Partial<VideoTexture>).isVideoTexture ? 1 : 0 },
  }
}

/** three.js leaves the colors of a video encoded and expects the shader to decode them. A photo arrives decoded. */
export const photoShader = /* glsl */ `
  uniform sampler2D photo;
  uniform mat3 crop;
  uniform float isVideo;
  vec3 photoAt(vec2 spot) {
    vec3 color = texture2D(photo, (crop * vec3(spot, 1.0)).xy).rgb;
    vec3 decoded = mix(color / 12.92, pow((color + 0.055) / 1.055, vec3(2.4)), step(0.04045, color));
    return mix(color, decoded, isVideo);
  }
`
