import { useEffect, useState } from 'react'
import { Icon } from '@/components/Icon'
import { track } from '@/features/analytics/analytics'
import { downloadBlob } from '@/lib/downloadBlob'
import { canShareFile, shareFile } from '@/lib/shareFile'
import { type Channel, embedCode, pageUrl, postLinks, signature } from './shareLinks'
import styles from './ShareOptions.module.css'

const STATUS_FOR = 4000

const channels: { channel: Channel; label: string }[] = [
  { channel: 'whatsapp', label: 'WhatsApp' },
  { channel: 'instagram', label: 'Instagram' },
  { channel: 'x', label: 'X' },
  { channel: 'bluesky', label: 'Bluesky' },
]

/** Phones have the app itself in their share sheet. Computers don't. */
const isPhone = () => matchMedia('(pointer: coarse)').matches

export interface ShareOptionsProps {
  title: string
  /** What the signature calls this website. */
  site: string
  filming: boolean
  /** null until the video is ready, and when it couldn't be made. */
  file: File | null
}

/** The channels get the video with a signature. Copy link and Embed share the website. */
export function ShareOptions({ title, site, filming, file }: ShareOptionsProps) {
  const [copied, setCopied] = useState<'link' | 'embed' | null>(null)
  const [status, setStatus] = useState('')
  const url = pageUrl()

  useEffect(() => {
    if (!status) return
    const timer = setTimeout(() => {
      setStatus('')
      setCopied(null)
    }, STATUS_FOR)
    return () => clearTimeout(timer)
  }, [status])

  const copy = async (what: 'link' | 'embed') => {
    try {
      await navigator.clipboard.writeText(what === 'link' ? url : embedCode(title, site, url))
      setCopied(what)
      track('share', { method: what })
      setStatus(what === 'link' ? 'Link copied' : 'Embed code copied')
    } catch {
      setStatus("This browser didn't allow copying")
    }
  }

  /**
   * No website can put a video into someone's post. On a phone the share sheet passes it to the app.
   * On a computer the video is saved, and the app opens with the signature filled in.
   */
  const send = async (channel: Channel) => {
    const text = signature(site, url)
    // Some apps drop the text that comes with a video, so it can be pasted too. Not awaited: sharing has to start within the press.
    const copying = navigator.clipboard?.writeText(text).then(() => true, () => false)
    if (file && isPhone() && canShareFile(file)) {
      if (!(await shareFile(file, text))) return
      track('share', { method: channel })
      if (await copying) setStatus("Text missing? It's copied, just paste it")
      return
    }
    if (file) downloadBlob(file, file.name)
    track('share', { method: channel })
    window.open(postLinks(text)[channel], '_blank', 'noopener')
    if (file) setStatus(channel === 'instagram' ? 'Video saved. Add it and paste the text' : 'Video saved. Add it to your post')
  }

  return (
    <div>
      <ul className={styles.options}>
        <li>
          <button type="button" className={styles.option} onClick={() => copy('link')}>
            <Tile icon={copied === 'link' ? 'check' : 'link'} />
            Copy link
          </button>
        </li>
        {channels.map(({ channel, label }) => (
          <li key={channel}>
            <button type="button" className={styles.option} disabled={filming} onClick={() => send(channel)}>
              <Tile icon={`${channel}-logo`} />
              {label}
            </button>
          </li>
        ))}
        <li>
          <button type="button" className={styles.option} onClick={() => copy('embed')}>
            <Tile icon={copied === 'embed' ? 'check' : 'code'} />
            Embed
          </button>
        </li>
      </ul>
      <p role="status" className={styles.status}>
        {status}
      </p>
    </div>
  )
}

const Tile = ({ icon }: { icon: string }) => (
  <span className={styles.tile}>
    <Icon name={icon} />
  </span>
)
