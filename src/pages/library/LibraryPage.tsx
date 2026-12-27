import { useSyncExternalStore } from 'react'
import { Tabs } from '@/components/Tabs'
import { AssetsTab } from './AssetsTab'
import { ComponentsTab } from './ComponentsTab'
import styles from './LibraryPage.module.css'
import { PrimitivesTab } from './PrimitivesTab'

const tabs = [
  { value: 'components', label: 'Components', content: <ComponentsTab /> },
  { value: 'primitives', label: 'Primitives', content: <PrimitivesTab /> },
  { value: 'assets', label: 'Assets', content: <AssetsTab /> },
] as const

type Tab = (typeof tabs)[number]['value']

/** The open tab lives in the URL hash, so you can send someone a link to it. */
function useTab(): [Tab, (tab: Tab) => void] {
  const hash = useSyncExternalStore(
    (onChange) => {
      window.addEventListener('hashchange', onChange)
      return () => window.removeEventListener('hashchange', onChange)
    },
    () => window.location.hash.slice(1),
  )
  const tab = tabs.find(({ value }) => value === hash)?.value ?? 'components'
  return [tab, (next) => window.location.replace(`#${next}`)]
}

export function LibraryPage() {
  const [tab, setTab] = useTab()
  return (
    <main className={styles.page}>
      <h1 className="sr-only">Library</h1>
      <Tabs label="Library" items={tabs} value={tab} onChange={setTab} />
    </main>
  )
}
