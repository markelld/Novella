import { useQuery } from '@apollo/client/react'
import { Link } from 'react-router'
import { Icon } from '../components/Icon'
import { EmptyState, Loading, PageTitle, SectionHeading } from '../components/ui'
import { graphql } from '../gql'
import type { BatchesQuery } from '../gql/graphql'

const BatchesDocument = graphql(`
  query Batches {
    batches: recipes(kind: BATCH) {
      ...BatchListItem
    }
    preps: recipes(kind: PREP) {
      ...BatchListItem
    }
  }

  fragment BatchListItem on Recipe {
    id
    slug
    name
    status
    builds {
      id
      yieldCount
    }
    usedIn {
      id
      name
    }
  }
`)

type Item = BatchesQuery['batches'][number]

export default function BatchesPage() {
  const { data, loading } = useQuery(BatchesDocument)

  return (
    <>
      <PageTitle eyebrow="Make ahead">Batches &amp; preps</PageTitle>
      {loading && !data ? (
        <Loading />
      ) : (
        <div className="flex flex-col gap-12">
          <Group title="Batches" items={data?.batches ?? []} />
          <Group title="Preps" items={data?.preps ?? []} />
        </div>
      )}
    </>
  )
}

function Group({ title, items }: { title: string; items: Item[] }) {
  return (
    <section aria-labelledby={`${title}-heading`}>
      <SectionHeading id={`${title}-heading`}>{title}</SectionHeading>
      {items.length === 0 ? (
        <EmptyState>No {title.toLowerCase()} yet.</EmptyState>
      ) : (
        <ul className="overflow-hidden rounded-[14px] border border-line bg-surface">
          {items.map((item) => {
            const yieldCount = item.builds.find((b) => b.yieldCount)?.yieldCount
            return (
              <li key={item.id} className="border-t border-line first:border-t-0">
                <Link to={`/recipes/${item.slug}`} className="flex min-h-[72px] items-center gap-4 px-5 py-3 hover:bg-surface-2">
                  <span className="min-w-0 flex-1">
                    <span className="type-display block text-[24px]">{item.name}</span>
                    {item.usedIn.length > 0 && (
                      <span className="block truncate text-sm text-muted">Used in {item.usedIn.map((r) => r.name).join(', ')}</span>
                    )}
                  </span>
                  {yieldCount && <span className="shrink-0 text-sm font-bold whitespace-nowrap">{yieldCount} cocktails</span>}
                  <Icon name="chevronRight" size={18} className="shrink-0 text-muted" />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
