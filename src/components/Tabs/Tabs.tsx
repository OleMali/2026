import { Tabs as BaseTabs } from '@base-ui/react/tabs'
import type { ReactNode } from 'react'
import segmented from '../SegmentedControl/segmented.module.css'
import styles from './Tabs.module.css'

export interface TabItem<T extends string> {
  value: T
  label: string
  content: ReactNode
}

export interface TabsProps<T extends string> {
  label: string
  items: readonly TabItem<T>[]
  value: T
  onChange: (value: T) => void
}

export function Tabs<T extends string>({ label, items, value, onChange }: TabsProps<T>) {
  return (
    <BaseTabs.Root value={value} onValueChange={(next) => onChange(next as T)}>
      <div className={styles.bar}>
        <BaseTabs.List aria-label={label} className={segmented.list}>
          {items.map((item) => (
            <BaseTabs.Tab key={item.value} value={item.value} className={segmented.item}>
              {item.label}
            </BaseTabs.Tab>
          ))}
        </BaseTabs.List>
      </div>
      {items.map((item) => (
        <BaseTabs.Panel key={item.value} value={item.value}>
          {item.content}
        </BaseTabs.Panel>
      ))}
    </BaseTabs.Root>
  )
}
