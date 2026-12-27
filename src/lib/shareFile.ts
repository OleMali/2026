import { downloadBlob } from './downloadBlob'

export const canShareFile = (file: File) => navigator.canShare?.({ files: [file] }) ?? false

/** Opens the system's share sheet. Saves the file if that turns out not to work. True once it was handed to an app. */
export async function shareFile(file: File, text: string) {
  try {
    const both = { files: [file], text }
    await navigator.share(navigator.canShare(both) ? both : { files: [file] })
    return true
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return false // Closed without choosing an app.
    downloadBlob(file, file.name)
    return false
  }
}
