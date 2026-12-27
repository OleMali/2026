import clsx from 'clsx'
import type { ComponentProps } from 'react'
import { Icon } from '../Icon'
import type { IconName } from '../Icon'
import styles from './IconButton.module.css'

export interface IconButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
  icon: IconName
  /** Required: an icon on its own says nothing to a screen reader. */
  label: string
  variant?: 'solid' | 'ghost'
}

export function IconButton({ icon, label, variant = 'solid', className, type = 'button', ...props }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={clsx(styles.iconButton, styles[variant], className)}
      {...props}
    >
      <Icon name={icon} />
    </button>
  )
}
