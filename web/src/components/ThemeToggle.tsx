import { useThemePreference, type ThemePreference } from '../lib/theme'
import { Icon, type IconName } from './Icon'
import { Segmented } from './ui'

const order: ThemePreference[] = ['system', 'light', 'dark']
const icon: Record<ThemePreference, IconName> = { system: 'monitor', light: 'sun', dark: 'moon' }
const label: Record<ThemePreference, string> = { system: 'System', light: 'Light', dark: 'Dark' }

/** Header button: cycles System → Light → Dark. */
export function ThemeToggle() {
  const { preference, setPreference } = useThemePreference()
  const next = order[(order.indexOf(preference) + 1) % order.length]
  return (
    <button
      type="button"
      onClick={() => setPreference(next)}
      className="grid size-11 place-items-center rounded-full text-ink hover:bg-surface-2"
      aria-label={`Theme: ${label[preference]}. Switch to ${label[next]}.`}
      title={`Theme: ${label[preference]}`}
    >
      <Icon name={icon[preference]} />
    </button>
  )
}

/** Account screen: the full System / Light / Dark picker. */
export function ThemePicker() {
  const { preference, setPreference } = useThemePreference()
  return (
    <Segmented
      label="Theme"
      value={preference}
      onChange={setPreference}
      options={order.map((value) => ({ value, label: label[value] }))}
    />
  )
}
