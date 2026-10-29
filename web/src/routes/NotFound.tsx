import { ButtonLink, PageTitle } from '../components/ui'

export default function NotFound() {
  return (
    <>
      <PageTitle eyebrow="404">Not on the menu</PageTitle>
      <p className="mb-6 text-muted">That page doesn't exist, or it's been retired.</p>
      <ButtonLink to="/">Back to The Book</ButtonLink>
    </>
  )
}
