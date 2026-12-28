import { downloadBlob } from './downloadBlob'
import { isAppleTouch } from './isAppleTouch'

/**
 * Downloads the video. iPhones and iPads would put a download in Files, never in Photos,
 * so they get the share sheet, which has Save Video.
 */
export async function saveVideo(file: File) {
  const data = { files: [file] }
  if (!isAppleTouch() || !navigator.canShare?.(data)) return downloadBlob(file, file.name)
  try {
    await navigator.share(data)
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return // Closed without saving.
    downloadBlob(file, file.name)
  }
}
