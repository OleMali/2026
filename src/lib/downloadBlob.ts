export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  // Safari reads the URL after click() returns.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
