import { icons, type IconName } from './icons'
import styles from './Icon.module.css'

export interface IconProps {
  name: IconName
}

/** Always decorative. The control around it carries the label. */
export function Icon({ name }: IconProps) {
  return <span aria-hidden className={styles.icon} dangerouslySetInnerHTML={{ __html: icons[name] ?? '' }} />
}
