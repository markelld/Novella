import { PageTitle } from '../components/ui'

export default function ComingSoon({ title }: { title: string }) {
  return <PageTitle eyebrow="Coming next">{title}</PageTitle>
}
