/** The address of the tree, without anything after it. */
export const pageUrl = () => new URL('.', location.href).href

/** Links that open an app with a post or message ready to send. They can carry text, but no video. */
export function shareLinks(title: string, url: string) {
  const text = encodeURIComponent(`${title} ${url}`)
  return {
    whatsapp: `https://wa.me/?text=${text}`,
    x: `https://x.com/intent/post?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,
    bluesky: `https://bsky.app/intent/compose?text=${text}`,
  }
}

/** HTML that shows the tree on another website. */
export const embedCode = (title: string, url: string) =>
  `<iframe src="${url}" title="${title}" width="100%" height="640" style="border:0" allow="autoplay; encrypted-media" loading="lazy"></iframe>`
