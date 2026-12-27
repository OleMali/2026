import { Button } from '@/components/Button'

export default function Demo() {
  return (
    <>
      <Button variant="primary">Primary</Button>
      <Button>Secondary</Button>
      <Button variant="primary" size="large">
        Large
      </Button>
      <Button disabled>Disabled</Button>
    </>
  )
}
