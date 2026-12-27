import type { ComponentType } from 'react'
import styles from './LibraryPage.module.css'
import { Section } from './Section'

// Every *.demo.tsx is rendered and printed from the same file, so the preview and the code always match.
const demos = import.meta.glob<ComponentType>('/src/components/*/*.demo.tsx', { eager: true, import: 'default' })
const sources = import.meta.glob<string>('/src/components/*/*.demo.tsx', {
  eager: true,
  query: '?raw',
  import: 'default',
})

export function ComponentsTab() {
  return Object.entries(demos).map(([path, Demo]) => (
    <Section key={path} title={path.split('/').pop()!.replace('.demo.tsx', '')}>
      <div className={styles.preview}>
        <Demo />
      </div>
      <pre className={styles.code} tabIndex={0}>
        <code>{sources[path]?.trim()}</code>
      </pre>
    </Section>
  ))
}
