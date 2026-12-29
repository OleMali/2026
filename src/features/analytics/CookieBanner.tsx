import { Button } from '@/components/Button'
import { Glass } from '@/components/Glass'
import { answerCookies, useAnalytics } from './analytics'
import styles from './CookieBanner.module.css'

export interface CookieBannerProps {
  text: string
  /** Where people can read what is counted. */
  details: { label: string; href: string }
}

/** Asks before anything is counted. The page works the same with either answer, and without one. */
export function CookieBanner({ text, details }: CookieBannerProps) {
  const asking = useAnalytics(({ enabled, answer }) => enabled && answer === null)
  if (!asking) return null
  return (
    <Glass data-theme="foil" role="region" aria-label="Cookies" className={styles.banner}>
      <p>
        {text}{' '}
        <a href={details.href} target="_blank" rel="noopener">
          {details.label}
        </a>
      </p>
      {/* The same look for both, so neither is the easier answer. */}
      <div className={styles.answers}>
        <Button onClick={() => answerCookies('no')}>Decline</Button>
        <Button onClick={() => answerCookies('yes')}>Accept</Button>
      </div>
    </Glass>
  )
}
