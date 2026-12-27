// Turns pictures of trees into the pixelated README cover. Several pictures stand side by side.
// Usage: npm run thumbnail -- foil.png kilim.png pixel.png geometric.png
import sharp from 'sharp'

const inputs = process.argv.slice(2)
if (inputs.length === 0) {
  console.error('Usage: npm run thumbnail -- path/to/tree.png [more trees]')
  process.exit(1)
}

// 1280x640 is GitHub's social preview size.
const WIDTH = 1280
const HEIGHT = 640
const PIXEL = 4

const width = Math.floor(WIDTH / PIXEL / inputs.length)
const height = HEIGHT / PIXEL
const trees = await Promise.all(
  inputs.map((input) =>
    sharp(input)
      .resize(width, height, { fit: 'cover', position: 'bottom' })
      .modulate({ saturation: 1.15, brightness: 1.1 }) // Averaging pixels dulls the lights.
      .png()
      .toBuffer(),
  ),
)

const small = await sharp({ create: { width: width * inputs.length, height, channels: 3, background: 'black' } })
  .composite(trees.map((input, i) => ({ input, left: i * width, top: 0 })))
  .png()
  .toBuffer()

await sharp(small)
  .resize(WIDTH, HEIGHT, { fit: 'fill', kernel: 'nearest' })
  .png({ palette: true, colours: 128, dither: 0 })
  .toFile('public/thumbnail.png')

console.log('Wrote public/thumbnail.png')
