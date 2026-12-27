import { Dialog as BaseDialog } from '@base-ui/react/dialog'
import clsx from 'clsx'
import type { ReactNode } from 'react'
import { Glass } from '../Glass'
import { IconButton } from '../IconButton'
import styles from './Dialog.module.css'

export interface DialogProps {
  title: string
  open: boolean
  onClose: () => void
  /** Liquid glass in the colors of the toolbar, instead of the page's own surface. */
  glass?: boolean
  children: ReactNode
}

export function Dialog({ title, open, onClose, glass = false, children }: DialogProps) {
  return (
    <BaseDialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className={styles.backdrop} />
        <BaseDialog.Popup
          render={glass ? <Glass data-theme="foil" /> : undefined}
          className={clsx(styles.popup, !glass && styles.solid)}
        >
          <header className={styles.header}>
            <BaseDialog.Title className={styles.title}>{title}</BaseDialog.Title>
            <BaseDialog.Close render={<IconButton icon="x" label="Close" variant="ghost" />} />
          </header>
          {children}
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  )
}
