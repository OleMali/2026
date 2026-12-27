import { TextField } from '@/components/TextField'

export default function Demo() {
  return (
    <>
      <TextField label="Label" />
      <TextField label="With an error" error="Error message" />
    </>
  )
}
