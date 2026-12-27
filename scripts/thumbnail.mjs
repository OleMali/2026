// Turns a picture of a tree into the pixelated README cover.
// Usage: npm run thumbnail -- path/to/tree.png
import sharp from 'sharp'

const [input] = process.argv.slice(2)
if (!input) {
  console.error('Usage: npm run thumbnail -- path/to/tree.png')
  process.exit(1)
}

// 1280x640 is GitHub's social preview size.
const WIDTH = 1280
const HEIGHT = 640
const PIXEL = 8

const small = await sharp(input)
  .resize(WIDTH / PIXEL, HEIGHT / PIXEL, { fit: 'cover' })
  .modulate({ saturation: 1.25, brightness: 1.15 }) // Averaging pixels dulls the lights.
  .png()
  .toBuffer()

await sharp(small)
  .resize(WIDTH, HEIGHT, { kernel: 'nearest' })
  .png({ palette: true, colours: 48, dither: 0 })
  .toFile('public/thumbnail.png')

console.log('Wrote public/thumbnail.png')
