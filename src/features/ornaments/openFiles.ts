import { track } from '@/features/analytics/analytics'

/** The file input in MediaSquare. */
export const FILES_ID = 'media-files'

/** Opens the gallery on a phone and the file window on a computer. Browsers allow it only right after a press. */
export function openFiles() {
  track('open_gallery')
  document.getElementById(FILES_ID)?.click()
}
