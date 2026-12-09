import { useEffect, useState } from 'react'

export type ThemePreference = 'system' | 'light' | 'dark'
export type Theme = 'light' | 'dark'

// Keep the key and colors in sync with the inline script in index.html.
const STORAGE_KEY = 'novela-theme'
const THEME_COLOR: Record<Theme, string> = { dark: '#2A0D0C', light: '#F4EBD7' }
const lightQuery = () => window.matchMedia('(prefers-color-scheme: light)')

/** The site is dark by default. Light, or following the device (System), are opt-in. */
export const DEFAULT_PREFERENCE: ThemePreference = 'dark'

export function readPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'system' || stored === 'light' || stored === 'dark') return stored
  } catch {
    // Storage can be blocked (private mode); fall back to the default.
  }
  return DEFAULT_PREFERENCE
}

export function resolveTheme(preference: ThemePreference): Theme {
  if (preference !== 'system') return preference
  return lightQuery().matches ? 'light' : 'dark'
}

export function applyTheme(preference: ThemePreference) {
  const theme = resolveTheme(preference)
  document.documentElement.dataset.theme = theme
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme])
}

function savePreference(preference: ThemePreference) {
  try {
    if (preference === DEFAULT_PREFERENCE) localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, preference)
  } catch {
    // Not persisted, but still applied for this visit.
  }
}

const listeners = new Set<(preference: ThemePreference) => void>()

export function useThemePreference() {
  const [preference, setPreferenceState] = useState<ThemePreference>(readPreference)

  useEffect(() => {
    listeners.add(setPreferenceState)
    return () => {
      listeners.delete(setPreferenceState)
    }
  }, [])

  // While following the system, track OS changes live.
  useEffect(() => {
    if (preference !== 'system') return
    const query = lightQuery()
    const onChange = () => applyTheme('system')
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [preference])

  const setPreference = (next: ThemePreference) => {
    savePreference(next)
    applyTheme(next)
    listeners.forEach((listener) => listener(next))
  }

  return { preference, theme: resolveTheme(preference), setPreference }
}
