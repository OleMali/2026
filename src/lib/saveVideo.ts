import { downloadBlob } from './downloadBlob'
import { isAppleTouch } from './isAppleTouch'

/**
 * Downloads the video. iPhones and iPads would put a download in Files, never in Photos,
 * so they get the share sheet, which has Save Video. False if they closed it without saving.
 */
export async function saveVideo(file: File) {
  const data = { files: [file] }
  if (!isAppleTouch() || !navigator.canShare?.(data)) {
    downloadBlob(file, file.name)
    return true
  }
  try {
    await navigator.share(data)
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return false
    downloadBlob(file, file.name)
  }
  return true
}
