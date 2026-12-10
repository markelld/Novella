// After a deploy the old build's page files are gone, so a tab opened before it
// fails to load any page it hasn't loaded yet. The HTML is never cached, so a
// reload picks up the new build.

const KEY = 'novela-reloaded-for'

/** Chrome, Safari and Firefox word a failed `import()` differently. */
export function isStaleBuildError(error: unknown) {
  return (
    error instanceof Error &&
    /dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(error.message)
  )
}

/**
 * Reloads once per path; returns false if this path already had its reload
 * (the file really is missing) so the caller shows an error instead of looping.
 */
export function reloadOnce(path: string, reload = () => window.location.reload()) {
  try {
    if (sessionStorage.getItem(KEY) === path) return false
    sessionStorage.setItem(KEY, path)
  } catch {
    return false // No storage, no way to stop a loop.
  }
  reload()
  return true
}

/** Called once a page has loaded, so a later deploy gets its own reload. */
export function clearReload() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // Nothing to clear.
  }
}
