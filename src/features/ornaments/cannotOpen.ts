/** Every browser opens these. If one of them fails, the file is broken, not the format. */
const COMMON = ['JPG', 'JPEG', 'PNG', 'WEBP', 'GIF', 'MP4']

/** What people try to add and browsers may refuse. Anything else is 'other', because the end of a file name can be someone's own words. */
const KNOWN = [...COMMON, 'HEIC', 'HEIF', 'AVIF', 'TIFF', 'TIF', 'DNG', 'RAW', 'SVG', 'BMP', 'PDF', 'MOV', 'AVI', 'MKV', 'WEBM', 'M4V']

export function formatOf(name: string) {
  const format = /\.(\w+)$/.exec(name)?.[1]?.toUpperCase() ?? ''
  return KNOWN.includes(format) ? format : 'other'
}

/** Says in a few words why files were not added, like "HEIC isn't supported". */
export function cannotOpen(names: string[]): string {
  const formats = new Set(names.map((name) => /\.(\w+)$/.exec(name)?.[1]?.toUpperCase()))
  const [format] = formats
  const count = names.length
  if (formats.size === 1 && format && !COMMON.includes(format)) {
    return count === 1 ? `${format} isn't supported` : `${count} ${format} files aren't supported`
  }
  return count === 1 ? "This file can't be opened" : `${count} files can't be opened`
}
