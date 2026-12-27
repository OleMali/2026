/** The file input in MediaSquare. */
export const FILES_ID = 'media-files'

/** Opens the gallery on a phone and the file window on a computer. Browsers allow it only right after a press. */
export const openFiles = () => document.getElementById(FILES_ID)?.click()
