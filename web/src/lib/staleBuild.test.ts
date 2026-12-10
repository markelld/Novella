import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearReload, isStaleBuildError, reloadOnce } from './staleBuild'

beforeEach(() => {
  const store = new Map<string, string>()
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  })
})
afterEach(() => vi.unstubAllGlobals())

describe('isStaleBuildError', () => {
  it("recognises each browser's failed page load", () => {
    expect(isStaleBuildError(new TypeError('Failed to fetch dynamically imported module: https://x/assets/A-1.js'))).toBe(true)
    expect(isStaleBuildError(new TypeError('Importing a module script failed.'))).toBe(true)
    expect(isStaleBuildError(new TypeError('error loading dynamically imported module: https://x/assets/A-1.js'))).toBe(true)
    expect(isStaleBuildError(new Error('Cannot read properties of undefined'))).toBe(false)
    expect(isStaleBuildError('nope')).toBe(false)
  })
})

describe('reloadOnce', () => {
  it('reloads once per path, then gives up so it never loops', () => {
    const reload = vi.fn()
    expect(reloadOnce('/forgot-password', reload)).toBe(true)
    expect(reloadOnce('/forgot-password', reload)).toBe(false)
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('reloads again after a page loads, ready for the next deploy', () => {
    const reload = vi.fn()
    reloadOnce('/account', reload)
    clearReload()
    expect(reloadOnce('/account', reload)).toBe(true)
    expect(reload).toHaveBeenCalledTimes(2)
  })
})
