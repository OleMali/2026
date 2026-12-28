import clsx from 'clsx'
import type { ComponentProps } from 'react'
import styles from './Button.module.css'

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  size?: 'medium' | 'large'
}

export function Button({ variant = 'secondary', size = 'medium', className, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={clsx(styles.button, styles[variant], size === 'large' && styles.large, className)} {...props} />
}
