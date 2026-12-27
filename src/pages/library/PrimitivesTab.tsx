import type { CSSProperties } from 'react'
import { parseTokens, type Token, withPrefix } from '@/tokens/parseTokens'
import primitives from '@/tokens/primitives.css?raw'
import styles from './LibraryPage.module.css'
import { Section } from './Section'

const tokens = parseTokens(primitives)

/** Which CSS property shows a typography token best. */
const typeStyle = ({ name }: Token): CSSProperties => {
  if (name.startsWith('--font-')) return { fontFamily: `var(${name})` }
  if (name.startsWith('--weight-')) return { fontWeight: `var(${name})` }
  if (name.startsWith('--leading-')) return { lineHeight: `var(${name})` }
  return { fontSize: `var(${name})` }
}

const groups = [
  {
    title: 'Color',
    tokens: withPrefix(tokens, '--color-'),
    preview: ({ name }: Token) => <div className={styles.swatch} style={{ background: `var(${name})` }} />,
  },
  {
    title: 'Spacing',
    tokens: withPrefix(tokens, '--space-'),
    preview: ({ name }: Token) => <div className={styles.space} style={{ width: `var(${name})` }} />,
  },
  {
    title: 'Typography',
    tokens: withPrefix(tokens, '--font-', '--text-', '--weight-', '--leading-'),
    preview: (token: Token) => <span style={typeStyle(token)}>Aa</span>,
  },
  {
    title: 'Corners',
    tokens: withPrefix(tokens, '--radius-'),
    preview: ({ name }: Token) => <div className={styles.corner} style={{ borderRadius: `var(${name})` }} />,
  },
]

export function PrimitivesTab() {
  return groups.map((group) => (
    <Section key={group.title} title={group.title}>
      <ul className={styles.grid}>
        {group.tokens.map((token) => (
          <li key={token.name} className={styles.cell}>
            <div className={styles.cellPreview}>{group.preview(token)}</div>
            <code>{token.name}</code>
            <code className={styles.value}>{token.value}</code>
          </li>
        ))}
      </ul>
    </Section>
  ))
}
