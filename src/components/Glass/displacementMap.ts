interface Size {
  width: number
  height: number
  radius: number
}

/**
 * Red is horizontal shift, green is vertical, and mid-gray means "leave this pixel alone".
 * A blurred gray plate covers the middle, so only the rim refracts, like a real lens edge.
 */
export function displacementMap({ width, height, radius }: Size) {
  const rim = Math.min(width, height) * 0.16
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
<defs>
<linearGradient id="x"><stop stop-color="#f00"/><stop offset="1" stop-color="#000"/></linearGradient>
<linearGradient id="y" x2="0" y2="1"><stop stop-color="#0f0"/><stop offset="1" stop-color="#000"/></linearGradient>
<filter id="b"><feGaussianBlur stdDeviation="${rim / 2}"/></filter>
</defs>
<rect width="100%" height="100%"/>
<rect width="100%" height="100%" rx="${radius}" fill="url(#x)"/>
<rect width="100%" height="100%" rx="${radius}" fill="url(#y)" style="mix-blend-mode:screen"/>
<rect x="${rim}" y="${rim}" width="${width - rim * 2}" height="${height - rim * 2}" rx="${Math.max(radius - rim, 0)}" fill="#808000" filter="url(#b)"/>
</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
