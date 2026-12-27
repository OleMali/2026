import { downloadBlob } from './downloadBlob'

export const canShareFile = (file: File) => navigator.canShare?.({ files: [file] }) ?? false

/** Opens the system's share sheet. Saves the file if that turns out not to work. */
export async function shareFile(file: File) {
  try {
    await navigator.share({ files: [file] })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return // Closed without choosing an app.
    downloadBlob(file, file.name)
  }
}
