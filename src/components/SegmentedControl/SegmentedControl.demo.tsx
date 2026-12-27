import { useState } from 'react'
import { SegmentedControl } from '@/components/SegmentedControl'

const options = [
  { value: 'one', label: 'One' },
  { value: 'two', label: 'Two' },
  { value: 'three', label: 'Three' },
] as const

export default function Demo() {
  const [value, setValue] = useState<(typeof options)[number]['value']>('one')
  return <SegmentedControl label="Example" options={options} value={value} onChange={setValue} />
}
