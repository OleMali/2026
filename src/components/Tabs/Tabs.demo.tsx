import { useState } from 'react'
import { Tabs } from '@/components/Tabs'

const items = [
  { value: 'one', label: 'One', content: <p>Panel one</p> },
  { value: 'two', label: 'Two', content: <p>Panel two</p> },
] as const

export default function Demo() {
  const [value, setValue] = useState<(typeof items)[number]['value']>('one')
  return <Tabs label="Example" items={items} value={value} onChange={setValue} />
}
