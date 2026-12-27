import { useEffect, useState } from 'react'
import { Icon } from '@/components/Icon'
import { downloadBlob } from '@/lib/downloadBlob'
import { canShareFile, shareFile } from '@/lib/shareFile'
import { embedCode, pageUrl, shareLinks } from './shareLinks'
import styles from './ShareOptions.module.css'

const STATUS_FOR = 4000

/** Phones have the app itself in their share sheet. Computers don't. */
const isPhone = () => matchMedia('(pointer: coarse)').matches

export interface ShareOptionsProps {
  title: string
  /** null until the video is ready. */
  file: File | null
}

/** Copy link, WhatsApp, and X share the address. Instagram and messages share the video. */
export function ShareOptions({ title, file }: ShareOptionsProps) {
  const [copied, setCopied] = useState<'link' | 'embed' | null>(null)
  const [status, setStatus] = useState('')
  const url = pageUrl()
  const links = shareLinks(title, url)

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
      await navigator.clipboard.writeText(what === 'link' ? url : embedCode(title, url))
      setCopied(what)
      setStatus(what === 'link' ? 'Link copied' : 'Embed code copied')
    } catch {
      setStatus("This browser didn't allow copying")
    }
  }

  // No website can post to Instagram, so the video goes there through the phone, or by hand.
  const toInstagram = () => {
    if (!file) return
    if (isPhone() && canShareFile(file)) return void shareFile(file)
    downloadBlob(file, file.name)
    window.open('https://www.instagram.com/', '_blank', 'noopener')
    setStatus('Video saved. Add it to a new post on Instagram')
  }

  const toMessage = () => {
    if (file && canShareFile(file)) void shareFile(file)
    else location.href = links.message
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
        <li>
          <a className={styles.option} href={links.whatsapp} target="_blank" rel="noreferrer">
            <Tile icon="whatsapp-logo" />
            WhatsApp
          </a>
        </li>
        <li>
          <button type="button" className={styles.option} disabled={!file} onClick={toInstagram}>
            <Tile icon="instagram-logo" />
            Instagram
          </button>
        </li>
        <li>
          <a className={styles.option} href={links.x} target="_blank" rel="noreferrer">
            <Tile icon="x-logo" />X
          </a>
        </li>
        <li>
          <button type="button" className={styles.option} disabled={!file} onClick={toMessage}>
            <Tile icon="paper-plane-tilt" />
            Send as message
          </button>
        </li>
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
