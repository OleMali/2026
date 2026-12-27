const RATE = 48000
/** Seconds. The clip loops, and without this it would click at the end. */
const FADE = 0.5

/** The first `seconds` of a song in stereo, fading out at the end. A shorter song starts over. */
export async function decodeSong(blob: Blob, seconds: number): Promise<AudioBuffer> {
  const context = new OfflineAudioContext(2, seconds * RATE, RATE)
  const source = context.createBufferSource()
  source.buffer = await context.decodeAudioData(await blob.arrayBuffer())
  source.loop = true
  const volume = context.createGain()
  volume.gain.setValueAtTime(1, seconds - FADE)
  volume.gain.linearRampToValueAtTime(0, seconds)
  source.connect(volume).connect(context.destination)
  source.start()
  return context.startRendering()
}
