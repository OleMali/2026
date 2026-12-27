import { Icon, icons } from '@/components/Icon'
import styles from './LibraryPage.module.css'
import { Section } from './Section'

const logos = import.meta.glob<string>('/src/assets/logo/*.{svg,png,webp,jpg}', { eager: true, import: 'default' })
const illustrations = import.meta.glob<string>('/src/assets/illustrations/*.{svg,png,webp,jpg}', {
  eager: true,
  import: 'default',
})

export function AssetsTab() {
  return (
    <>
      <Section title="Icons">
        <ul className={styles.grid}>
          {Object.keys(icons).map((name) => (
            <li key={name} className={styles.cell}>
              <div className={styles.cellPreview}>
                <Icon name={name} />
              </div>
              <code>{name}</code>
            </li>
          ))}
        </ul>
      </Section>
      <Images title="Logo" files={logos} folder="src/assets/logo" />
      <Images title="Illustrations" files={illustrations} folder="src/assets/illustrations" />
    </>
  )
}

function Images({ title, files, folder }: { title: string; files: Record<string, string>; folder: string }) {
  const entries = Object.entries(files)
  return (
    <Section title={title}>
      {entries.length === 0 ? (
        <p className={styles.value}>
          Empty. Files added to <code>{folder}</code> appear here.
        </p>
      ) : (
        <ul className={styles.grid}>
          {entries.map(([path, url]) => (
            <li key={path} className={styles.cell}>
              <div className={styles.cellPreview}>
                <img src={url} alt="" className={styles.image} />
              </div>
              <code>{path.split('/').pop()}</code>
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}
