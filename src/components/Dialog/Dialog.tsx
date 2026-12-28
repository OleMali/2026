import { AlertDialog } from '@base-ui/react/alert-dialog'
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
  /** A question that needs an answer: no cross, and a press outside doesn't close it. */
  alert?: boolean
  children: ReactNode
}

export function Dialog({ title, open, onClose, glass = false, alert = false, children }: DialogProps) {
  const Root = alert ? AlertDialog.Root : BaseDialog.Root
  return (
    <Root open={open} onOpenChange={(next) => !next && onClose()}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className={styles.backdrop} />
        <BaseDialog.Popup
          render={glass ? <Glass data-theme="foil" /> : undefined}
          className={clsx(styles.popup, !glass && styles.solid)}
        >
          <header className={styles.header}>
            <BaseDialog.Title className={styles.title}>{title}</BaseDialog.Title>
            {!alert && <BaseDialog.Close render={<IconButton icon="x" label="Close" variant="ghost" />} />}
          </header>
          {children}
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </Root>
  )
}
