import { PageTitle } from '../components/ui'

export function Placeholder({ title }: { title: string }) {
  return <PageTitle eyebrow="Coming next">{title}</PageTitle>
}
