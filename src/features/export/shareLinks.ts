/** The address of the tree, without anything after it. */
export const pageUrl = () => new URL('.', location.href).href

/** Goes with every video, so whoever sees it can make their own. Apps turn the address into a link, but not words. */
export const signature = (site: string, url: string) => `Created in ${site}: ${url}`

export type Channel = 'whatsapp' | 'instagram' | 'x' | 'bluesky'

/** Where to post from a computer. Text can be filled in from outside, a video can't. Instagram takes neither. */
export function postLinks(text: string): Record<Channel, string> {
  const encoded = encodeURIComponent(text)
  return {
    whatsapp: `https://wa.me/?text=${encoded}`,
    instagram: 'https://www.instagram.com/',
    x: `https://x.com/intent/post?text=${encoded}`,
    bluesky: `https://bsky.app/intent/compose?text=${encoded}`,
  }
}

/** HTML that shows the tree on another website. Here the words themselves can be the link. */
export const embedCode = (title: string, site: string, url: string) =>
  `<iframe src="${url}" title="${title}" width="100%" height="640" style="border:0" allow="autoplay; encrypted-media" loading="lazy"></iframe>
<p>Created in <a href="${url}">${site}</a></p>`
