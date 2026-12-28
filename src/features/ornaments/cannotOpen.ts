/** Every browser opens these. If one of them fails, the file is broken, not the format. */
const COMMON = ['JPG', 'JPEG', 'PNG', 'WEBP', 'GIF', 'MP4']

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
