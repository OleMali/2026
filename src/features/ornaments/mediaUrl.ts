import type { Media } from './slots'

const urls = new Map<string, string>()

/** One object URL per item, shared by everything that shows it. */
export function mediaUrl(media: Media): string {
  let url = urls.get(media.id)
  if (!url) {
    url = URL.createObjectURL(media.blob)
    urls.set(media.id, url)
  }
  return url
}

export function releaseMediaUrl(media: Media) {
  const url = urls.get(media.id)
  if (url) URL.revokeObjectURL(url)
  urls.delete(media.id)
}
