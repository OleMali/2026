import { Toggle } from '@base-ui/react/toggle'
import { ToggleGroup } from '@base-ui/react/toggle-group'
import { Icon, type IconName } from '../Icon'
import styles from './segmented.module.css'

export interface SegmentedOption<T extends string> {
  value: T
  label: string
  /** With an icon, the label is read out instead of shown. */
  icon?: IconName
  /** An image URL, shown as a small round preview. Also hides the label. */
  swatch?: string
}

export interface SegmentedControlProps<T extends string> {
  label: string
  options: readonly SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
}

/** Picks one value. To switch between panels of content, use Tabs. */
export function SegmentedControl<T extends string>({ label, options, value, onChange }: SegmentedControlProps<T>) {
  return (
    <ToggleGroup
      aria-label={label}
      className={styles.list}
      value={[value]}
      // Pressing the selected option again would clear the group. One is always selected.
      onValueChange={([next]) => next && onChange(next as T)}
    >
      {options.map((option) => (
        <Toggle
          key={option.value}
          value={option.value}
          className={styles.item}
          aria-label={option.icon || option.swatch ? option.label : undefined}
          title={option.icon || option.swatch ? option.label : undefined}
        >
          <OptionContent {...option} />
        </Toggle>
      ))}
    </ToggleGroup>
  )
}

function OptionContent({ label, icon, swatch }: SegmentedOption<string>) {
  if (swatch) return <img src={swatch} alt="" draggable={false} className={styles.swatch} />
  return icon ? <Icon name={icon} /> : label
}
