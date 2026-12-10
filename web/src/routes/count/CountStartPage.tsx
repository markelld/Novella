import { useMutation, useQuery } from '@apollo/client/react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Icon } from '../../components/Icon'
import { Badge, Button, Card, FormError, Loading, PageTitle } from '../../components/ui'
import { graphql } from '../../gql'
import { cn } from '../../lib/cn'
import { useDiscardCount } from './useDiscardCount'

const CountStartDocument = graphql(`
  query CountStart {
    countLocations
    counts(status: OPEN) {
      id
      location
      label
      countedCount
      totalCount
      createdAt
      user {
        id
        name
      }
    }
  }
`)

const StartCountMutation = graphql(`
  mutation StartCount($location: String) {
    startCount(location: $location) {
      resumed
      count {
        id
      }
      errors {
        message
      }
    }
  }
`)

export default function CountStartPage() {
  const navigate = useNavigate()
  const { data, loading } = useQuery(CountStartDocument, { fetchPolicy: 'cache-and-network' })
  const [startCount, { loading: starting }] = useMutation(StartCountMutation)
  const [error, setError] = useState<string | null>(null)
  const { canDiscard, discardCount, discarding } = useDiscardCount()

  const discard = async (count: { id: string; label: string; countedCount: number; user: { id: string; name: string } }) => {
    setError(null)
    const result = await discardCount({ ...count, counted: count.countedCount })
    if (result) setError(result)
  }

  const start = async (location: string | null) => {
    setError(null)
    try {
      const result = (await startCount({ variables: { location } })).data?.startCount
      if (result?.count) navigate(`/count/${result.count.id}`)
      else setError(result?.errors[0]?.message ?? "Couldn't start the count.")
    } catch {
      setError("Couldn't reach the server. Check the connection and try again.")
    }
  }

  if (loading && !data) return <Loading />
  const openCounts = data?.counts ?? []
  const openFor = (location: string | null) => openCounts.find((c) => c.location === location)
  const options: { location: string | null; label: string }[] = [
    { location: null, label: 'Full count' },
    ...(data?.countLocations ?? []).map((location) => ({ location, label: location })),
  ]

  return (
    <>
      <PageTitle eyebrow="Count · step 1">Where are you counting?</PageTitle>
      <div className="flex max-w-2xl flex-col gap-4">
        <FormError>{error}</FormError>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {options.map((option) => {
            const open = openFor(option.location)
            return (
              <li key={option.label}>
                <button
                  type="button"
                  disabled={starting}
                  onClick={() => start(option.location)}
                  className={cn(
                    'flex min-h-[88px] w-full items-center justify-between gap-3 rounded-[14px] border px-5 py-4 text-left disabled:opacity-60',
                    open ? 'border-ink bg-surface' : 'border-line hover:bg-surface',
                  )}
                >
                  <span>
                    <span className="type-display block text-[26px]">{option.label}</span>
                    {open ? (
                      <span className="block text-sm text-muted">
                        {open.countedCount} / {open.totalCount} counted · started by {open.user.name}
                      </span>
                    ) : (
                      option.location === null && <span className="block text-sm text-muted">Every item, every location</span>
                    )}
                  </span>
                  {open ? <Badge>Resume</Badge> : <Icon name="arrowRight" className="shrink-0 text-muted" />}
                </button>
                {open && canDiscard(open) && (
                  <Button variant="ghost" size="sm" onClick={() => discard(open)} disabled={discarding} className="mt-1 text-warn">
                    <Icon name="x" size={18} /> Delete this count
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
        {openCounts.length > 0 && (
          <Card className="text-sm text-muted">
            Open counts block a full count until they're submitted, and a full count blocks every location.
          </Card>
        )}
      </div>
    </>
  )
}
