import { useLocation, useRouteError } from 'react-router'
import { isStaleBuildError, reloadOnce } from '../lib/staleBuild'
import { Button, ButtonLink, Loading, PageTitle } from './ui'

/** Shown when a page fails to load or crashes. A deploy since the tab opened just reloads. */
export function RouteError() {
  const error = useRouteError()
  const { pathname } = useLocation()

  if (isStaleBuildError(error) && reloadOnce(pathname)) return <Loading label="Updating to the latest version" />

  return (
    <>
      <PageTitle eyebrow="Error">Something went wrong</PageTitle>
      <p className="mb-6 text-muted">
        {isStaleBuildError(error)
          ? "This page couldn't be loaded. Check the connection and try again."
          : 'Reloading usually fixes it. If it keeps happening, tell a manager what you were doing.'}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => window.location.reload()}>Reload</Button>
        <ButtonLink to="/" variant="secondary">
          Back to The Book
        </ButtonLink>
      </div>
    </>
  )
}
