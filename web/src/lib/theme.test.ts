// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readPreference, resolveTheme } from './theme'

// A device in light mode, so "dark" can only come from the default. Node's own
// localStorage shadows jsdom's, so the test brings a plain one.
beforeEach(() => {
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  })
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('light') }))
})
afterEach(() => vi.unstubAllGlobals())

describe('theme', () => {
  it('is dark for a first visit, even on a light-mode device', () => {
    expect(readPreference()).toBe('dark')
    expect(resolveTheme(readPreference())).toBe('dark')
  })

  it('keeps a choice of Light or System', () => {
    localStorage.setItem('novela-theme', 'light')
    expect(resolveTheme(readPreference())).toBe('light')
    localStorage.setItem('novela-theme', 'system')
    expect(readPreference()).toBe('system')
    expect(resolveTheme(readPreference())).toBe('light')
  })
})
