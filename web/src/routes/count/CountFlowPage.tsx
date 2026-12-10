import { useMutation, useQuery } from '@apollo/client/react'
import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Icon } from '../../components/Icon'
import { Badge, Button, ButtonLink, Chip, ChipRow, EmptyState, Eyebrow, FormError, Loading, PhotoPlaceholder, Segmented } from '../../components/ui'
import { graphql } from '../../gql'
import type { CountQuery, InventoryCategory } from '../../gql/graphql'
import { useMe } from '../../lib/auth'
import { cn } from '../../lib/cn'
import { CATEGORIES, CATEGORY_LABEL, formatCount, UNIT_LABEL } from '../inventory/shared'
import { categoryProgress, nextUncounted, type Show, visibleEntries } from './countList'

const CountDocument = graphql(`
  query Count($id: ID!) {
    count(id: $id) {
      id
      label
      status
      user {
        id
        name
      }
      entries {
        id
        previous
        quantity
        item {
          id
          name
          category
          location
          unit
          par
        }
      }
    }
  }
`)

const SaveEntriesMutation = graphql(`
  mutation SaveCountEntries($countId: ID!, $entries: [CountEntryInput!]!) {
    saveCountEntries(countId: $countId, entries: $entries) {
      entries {
        id
        quantity
      }
      errors {
        message
      }
    }
  }
`)

const DiscardCountMutation = graphql(`
  mutation DiscardCount($countId: ID!) {
    discardCount(countId: $countId) {
      countId
      errors {
        message
      }
    }
  }
`)

const SubmitCountMutation = graphql(`
  mutation SubmitCount($countId: ID!) {
    submitCount(countId: $countId) {
      count {
        id
        status
      }
      errors {
        message
      }
    }
  }
`)

type Count = NonNullable<CountQuery['count']>
type Entry = Count['entries'][number]

const round = (value: number) => Math.max(0, Math.round(value * 100) / 100)
/** A big swing from the last count is worth a second look. */
const isVariance = (entry: Entry) => entry.quantity != null && entry.previous != null && Math.abs(entry.quantity - entry.previous) > 1

export default function CountFlowPage() {
  const { id = '' } = useParams()
  const { data, loading } = useQuery(CountDocument, { variables: { id } })
  const count = data?.count

  if (loading && !data) return <Loading />
  if (!count) return <EmptyState>That count doesn't exist.</EmptyState>
  if (count.status === 'SUBMITTED') {
    return (
      <div className="flex flex-col items-start gap-4 p-4">
        <EmptyState>This count was already submitted.</EmptyState>
        <ButtonLink to="/inventory">Back to inventory</ButtonLink>
      </div>
    )
  }
  return <CountRunner count={count} />
}

function CountRunner({ count }: { count: Count }) {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const reviewing = params.get('step') === 'review'
  const catParam = params.get('cat') as InventoryCategory | null
  const category = catParam && CATEGORIES.includes(catParam) ? catParam : null
  const show: Show = params.get('show') === 'done' ? 'done' : 'todo'
  const iParam = params.get('i')
  const index = iParam == null ? null : Math.min(Math.max(0, Number(iParam) || 0), count.entries.length - 1)

  const [saveEntries] = useMutation(SaveEntriesMutation)
  // Entries whose save hasn't been confirmed. Saves retry on their own while
  // offline (RetryLink); anything here blocks submitting.
  const [unsaved, setUnsaved] = useState<Set<string>>(new Set())
  const [failed, setFailed] = useState<Set<string>>(new Set())

  const save = useCallback(
    (target: Entry, quantity: number | null) => {
      const mark = (setter: typeof setUnsaved, add: boolean) =>
        setter((prev) => {
          const next = new Set(prev)
          if (add) next.add(target.id)
          else next.delete(target.id)
          return next
        })
      mark(setUnsaved, true)
      mark(setFailed, false)
      saveEntries({
        variables: { countId: count.id, entries: [{ countEntryId: target.id, quantity }] },
        optimisticResponse: {
          __typename: 'Mutation',
          saveCountEntries: {
            __typename: 'SaveCountEntriesPayload',
            entries: [{ __typename: 'CountEntry', id: target.id, quantity }],
            errors: [],
          },
        },
      })
        .then(({ data }) => {
          if (data?.saveCountEntries?.errors.length) throw new Error(data.saveCountEntries.errors[0].message)
          mark(setUnsaved, false)
        })
        .catch(() => mark(setFailed, true))
    },
    [count.id, saveEntries],
  )

  // The category filter (and the Counted tab) follow you between the list, an item and review.
  const go = (next: Record<string, string>, replace = false) =>
    setParams({ ...(category && { cat: category }), ...next }, { replace })
  const openList = (nextShow: Show = show) => go(nextShow === 'done' ? { show: 'done' } : {})
  const openItem = (i: number) => go({ i: String(i), ...(show === 'done' && { show }) })
  const setCategory = (next: InventoryCategory | null) =>
    setParams({ ...(next && { cat: next }), ...(show === 'done' && { show }) }, { replace: true })

  if (reviewing) {
    return (
      <Review
        count={count}
        unsaved={unsaved}
        failed={failed}
        onRetry={() => count.entries.filter((e) => failed.has(e.id)).forEach((e) => save(e, e.quantity ?? null))}
        onJump={openItem}
        onBack={() => openList()}
        onDone={() => navigate('/inventory', { replace: true })}
      />
    )
  }

  const scoped = count.entries.filter((e) => !category || e.item.category === category)
  const scopeLabel = category ? CATEGORY_LABEL[category] : count.label

  if (index == null) {
    return (
      <CountList
        count={count}
        category={category}
        show={show}
        onCategory={setCategory}
        onShow={(next) => openList(next)}
        onOpen={openItem}
        onReview={() => go({ step: 'review' })}
      />
    )
  }

  const entry = count.entries[index]
  const next = nextUncounted(count.entries, index, category)

  return (
    <div className="flex min-h-dvh flex-col">
      <CountHeader
        eyebrow={`Count · ${scopeLabel}`}
        counted={scoped.filter((e) => e.quantity != null).length}
        total={scoped.length}
        back={{ label: 'Back to the list', onClick: () => openList() }}
      />
      {/* Remount per item so the stepper starts from that item's value. */}
      <ItemCounter
        key={entry.id}
        entry={entry}
        unsaved={unsaved.has(entry.id)}
        hasNext={next != null}
        onBack={() => openList()}
        onSave={(quantity) => {
          save(entry, quantity)
          if (next == null) openList()
          else go({ i: String(next) })
        }}
      />
    </div>
  )
}

/** Top bar for the list and the counter: back, where you are with progress, pause. */
function CountHeader({
  eyebrow,
  counted,
  total,
  back,
}: {
  eyebrow: string
  counted: number
  total: number
  back: { label: string; to?: string; onClick?: () => void }
}) {
  const backClass = 'grid size-12 place-items-center rounded-full hover:bg-surface-2'
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg">
      <div className="mx-auto flex h-16 max-w-2xl items-center gap-2 px-2">
        {back.to ? (
          <Link to={back.to} className={backClass} aria-label={back.label}>
            <Icon name="arrowLeft" />
          </Link>
        ) : (
          <button type="button" onClick={back.onClick} className={backClass} aria-label={back.label}>
            <Icon name="arrowLeft" />
          </button>
        )}
        <div className="min-w-0 flex-1 text-center">
          <Eyebrow className="truncate">{eyebrow}</Eyebrow>
          <p className="type-display text-[22px]" aria-live="polite">
            {counted} / {total} <span className="text-[15px] text-muted">counted</span>
          </p>
        </div>
        <Link to="/inventory" className="grid size-12 place-items-center rounded-full hover:bg-surface-2" aria-label="Pause count">
          <Icon name="pause" />
        </Link>
      </div>
      <div className="h-1 bg-surface-2" role="progressbar" aria-label="Items counted" aria-valuemin={0} aria-valuemax={total} aria-valuenow={counted}>
        <div className="h-full bg-ink transition-[width]" style={{ width: `${total ? (counted / total) * 100 : 0}%` }} />
      </div>
    </header>
  )
}

/* ── Step 2: pick an item ───────────────────────────────── */

function CountList({
  count,
  category,
  show,
  onCategory,
  onShow,
  onOpen,
  onReview,
}: {
  count: Count
  category: InventoryCategory | null
  show: Show
  onCategory: (category: InventoryCategory | null) => void
  onShow: (show: Show) => void
  onOpen: (index: number) => void
  onReview: () => void
}) {
  const [search, setSearch] = useState('')
  const progress = categoryProgress(count.entries)
  const scoped = count.entries.filter((e) => !category || e.item.category === category)
  const countedInScope = scoped.filter((e) => e.quantity != null).length
  const countedTotal = count.entries.filter((e) => e.quantity != null).length
  const rows = visibleEntries(count.entries, { category, show, search })
  const first = nextUncounted(count.entries, -1, category)
  const scopeName = category ? CATEGORY_LABEL[category] : 'this count'

  return (
    <div className="flex min-h-dvh flex-col">
      <CountHeader eyebrow={`Count · ${count.label}`} counted={countedTotal} total={count.entries.length} back={{ label: 'Back to count locations', to: '/count' }} />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 pt-4 pb-[calc(112px+env(safe-area-inset-bottom))]">
        <label className="relative block">
          <span className="sr-only">Search this count</span>
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search items"
            className="h-[50px] w-full rounded-[10px] border border-line bg-surface pr-4 pl-12 text-ink placeholder:text-muted"
          />
        </label>

        <ChipRow role="group" aria-label="Division">
          <Chip active={!category} onClick={() => onCategory(null)}>
            All <span className="text-xs opacity-70">{countedTotal}/{count.entries.length}</span>
          </Chip>
          {progress.map((p) => (
            <Chip key={p.category} active={category === p.category} onClick={() => onCategory(p.category)}>
              {CATEGORY_LABEL[p.category]}{' '}
              <span className="text-xs opacity-70">
                {p.counted}/{p.total}
              </span>
              {p.counted === p.total && (
                <>
                  <Icon name="check" size={16} />
                  <span className="sr-only">done</span>
                </>
              )}
            </Chip>
          ))}
        </ChipRow>

        <Segmented
          label="Show"
          value={show}
          onChange={onShow}
          options={[
            { value: 'todo', label: `To count (${scoped.length - countedInScope})` },
            { value: 'done', label: `Counted (${countedInScope})` },
          ]}
        />

        {rows.length === 0 ? (
          <EmptyState>
            {search.trim()
              ? `Nothing ${show === 'done' ? 'counted' : 'left to count'} matches “${search.trim()}”.`
              : show === 'todo'
                ? `Everything in ${scopeName} is counted.`
                : `Nothing counted in ${scopeName} yet.`}
          </EmptyState>
        ) : (
          <ul className="overflow-hidden rounded-[14px] border border-line bg-surface">
            {rows.map(({ entry, index }) => (
              <li key={entry.id} className="border-t border-line first:border-t-0">
                <button
                  type="button"
                  onClick={() => onOpen(index)}
                  className="flex min-h-16 w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-2"
                >
                  <span className="min-w-0">
                    <span className="block font-bold break-words">{entry.item.name}</span>
                    <span className="block text-sm text-muted">
                      {[
                        !category && CATEGORY_LABEL[entry.item.category],
                        `Par ${formatCount(entry.item.par)}`,
                        `Last ${formatCount(entry.previous)}`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                  <span className={cn('shrink-0 text-right', entry.quantity == null ? 'text-muted' : 'font-bold', isVariance(entry) && 'text-warn')}>
                    {entry.quantity == null ? '—' : `${formatCount(entry.quantity)} ${UNIT_LABEL[entry.item.unit]}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <DiscardCount count={count} />
      </main>

      <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto grid max-w-2xl grid-cols-[1fr_2fr] gap-3 p-3">
          <Button variant="secondary" onClick={onReview} className="h-16 text-[17px]">
            Review
          </Button>
          {first == null ? (
            <Button onClick={onReview} className="h-16 text-[17px]">
              Review &amp; submit
            </Button>
          ) : (
            <Button onClick={() => onOpen(first)} className="h-16 text-[17px]">
              <span className="truncate">{category ? `Count ${CATEGORY_LABEL[category]}` : 'Start counting'}</span>
            </Button>
          )}
        </div>
      </footer>
    </div>
  )
}

function ItemCounter({
  entry,
  unsaved,
  hasNext,
  onBack,
  onSave,
}: {
  entry: Entry
  unsaved: boolean
  hasNext: boolean
  onBack: () => void
  onSave: (quantity: number) => void
}) {
  // Start from the last saved count, else what was in stock.
  const [quantity, setQuantity] = useState(entry.quantity ?? entry.previous ?? 0)
  const [typing, setTyping] = useState(false)
  const unit = UNIT_LABEL[entry.item.unit]
  const step = (delta: number) => setQuantity((q) => round(q + delta))
  const setFraction = (fraction: number) => setQuantity((q) => round(Math.floor(q) + fraction))

  return (
    <>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 pt-5 pb-[calc(120px+env(safe-area-inset-bottom))]">
        <div className="flex gap-4">
          <PhotoPlaceholder label="Photo" className="aspect-square w-24 shrink-0" />
          <div className="min-w-0">
            <Eyebrow className="mb-1">
              {[CATEGORY_LABEL[entry.item.category], entry.item.location].filter(Boolean).join(' · ')}
            </Eyebrow>
            <h1 className="type-display text-[34px] break-words">{entry.item.name}</h1>
            <p className="mt-1 text-muted">
              Par {formatCount(entry.item.par)} {unit} · Last count {formatCount(entry.previous)}
            </p>
            {unsaved && (
              <Badge tone="warn" className="mt-2">
                Unsaved
              </Badge>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => step(-0.1)}
            className="grid size-[84px] shrink-0 place-items-center rounded-[14px] border border-line bg-surface active:bg-surface-2"
            aria-label="Minus 0.1"
          >
            <Icon name="minus" size={32} />
          </button>
          {typing ? (
            <label className="min-w-0 flex-1">
              <span className="sr-only">Quantity in {unit}</span>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step={0.1}
                autoFocus
                value={quantity}
                onChange={(event) => setQuantity(round(Number(event.target.value)))}
                onBlur={() => setTyping(false)}
                onKeyDown={(event) => event.key === 'Enter' && setTyping(false)}
                className="type-display h-[84px] w-full rounded-[14px] border border-ink bg-bg text-center text-[64px]"
              />
            </label>
          ) : (
            <button
              type="button"
              onClick={() => setTyping(true)}
              className="min-w-0 flex-1 text-center"
              aria-label={`Quantity ${formatCount(quantity)} ${unit}. Tap to type.`}
            >
              <span className="type-display block text-[64px] leading-none">{formatCount(quantity)}</span>
              <span className="text-sm text-muted">{unit} · tap to type</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => step(0.1)}
            className="grid size-[84px] shrink-0 place-items-center rounded-[14px] border border-line bg-surface active:bg-surface-2"
            aria-label="Plus 0.1"
          >
            <Icon name="plus" size={32} />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2" role="group" aria-label="Quick amounts">
          <QuickButton onClick={() => step(1)} label="+1 full" />
          <QuickButton onClick={() => setFraction(0.75)} label="¾" aria="Partial: three quarters" />
          <QuickButton onClick={() => setFraction(0.5)} label="½" aria="Partial: half" />
          <QuickButton onClick={() => setFraction(0.25)} label="¼" aria="Partial: one quarter" />
        </div>
        <p className="-mt-3 text-sm text-muted">¾ ½ ¼ set the open bottle on top of the full ones.</p>
      </main>

      <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto grid max-w-2xl grid-cols-[1fr_2fr] gap-3 p-3">
          <Button variant="secondary" onClick={onBack} className="h-20 text-[17px]">
            List
          </Button>
          <Button onClick={() => onSave(quantity)} className="h-20 text-[17px]">
            {hasNext ? 'Save & next' : 'Save'}
          </Button>
        </div>
      </footer>
    </>
  )
}

function QuickButton({ label, aria, onClick }: { label: string; aria?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={aria}
      className="type-display h-20 rounded-[14px] border border-line bg-surface text-[24px] active:bg-surface-2"
    >
      {label}
    </button>
  )
}

/** Whoever started the count, or a head bartender and up, can throw it away. */
function DiscardCount({ count }: { count: Count }) {
  const { me, isManager } = useMe()
  const navigate = useNavigate()
  const [discard, { loading }] = useMutation(DiscardCountMutation, { refetchQueries: ['CountStart', 'Inventory'] })
  const [error, setError] = useState<string | null>(null)
  if (!me || (me.id !== count.user.id && !isManager)) return null

  const counted = count.entries.filter((e) => e.quantity != null).length
  const onClick = async () => {
    const lost = counted ? ` The ${counted} ${counted === 1 ? 'number' : 'numbers'} entered so far will be lost.` : ''
    if (!window.confirm(`Delete this ${count.label.toLowerCase()} started by ${count.user.name}?${lost} Stock isn't changed.`)) return
    setError(null)
    try {
      const result = (await discard({ variables: { countId: count.id } })).data?.discardCount
      if (result?.countId) navigate('/count', { replace: true })
      else setError(result?.errors[0]?.message ?? "Couldn't delete the count.")
    } catch {
      setError("Couldn't reach the server. Check the connection and try again.")
    }
  }

  return (
    <div className="mt-4 flex flex-col items-start gap-2">
      <FormError>{error}</FormError>
      <Button variant="ghost" size="sm" onClick={onClick} disabled={loading} className="text-warn">
        <Icon name="x" size={18} /> {loading ? 'Deleting…' : 'Delete this count'}
      </Button>
    </div>
  )
}

/* ── Step 3: review ─────────────────────────────────────── */

function Review({
  count,
  unsaved,
  failed,
  onRetry,
  onJump,
  onBack,
  onDone,
}: {
  count: Count
  unsaved: Set<string>
  failed: Set<string>
  onRetry: () => void
  onJump: (index: number) => void
  onBack: () => void
  onDone: () => void
}) {
  const [submitCount, { loading }] = useMutation(SubmitCountMutation, { refetchQueries: ['Inventory', 'CountStart'] })
  const [error, setError] = useState<string | null>(null)
  const indexed = count.entries.map((entry, index) => ({ entry, index }))
  const uncounted = indexed.filter(({ entry }) => entry.quantity == null)
  const variances = indexed.filter(({ entry }) => isVariance(entry))

  const submit = async () => {
    setError(null)
    try {
      const result = (await submitCount({ variables: { countId: count.id } })).data?.submitCount
      if (result?.count) onDone()
      else setError(result?.errors[0]?.message ?? "Couldn't submit the count.")
    } catch {
      setError("Couldn't reach the server. Your counts are saved; try submitting again.")
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-6 px-4 py-6">
      <div>
        <Eyebrow className="mb-2">Count · {count.label} · review</Eyebrow>
        <h1 className="type-display text-[44px]">Check &amp; submit</h1>
        <p className="mt-2 text-muted">
          {count.entries.length - uncounted.length} of {count.entries.length} counted. Submitting sets what's in stock for every counted item;
          uncounted items keep their current number.
        </p>
      </div>

      <FormError>{error}</FormError>
      {unsaved.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-warn px-4 py-3 text-warn" role="status">
          <span className="font-medium">
            {unsaved.size} {unsaved.size === 1 ? 'entry is' : 'entries are'} still saving
            {failed.size > 0 && ' (offline?)'}.
          </span>
          {failed.size > 0 && (
            <Button size="sm" variant="secondary" onClick={onRetry}>
              Retry
            </Button>
          )}
        </div>
      )}

      <ReviewList title="Not counted" empty="Everything's counted." items={uncounted} onJump={onJump} detail={() => 'Not counted'} />
      <ReviewList
        title="Big changes"
        empty="No big swings from the last count."
        items={variances}
        onJump={onJump}
        detail={(entry) => `${formatCount(entry.previous)} → ${formatCount(entry.quantity)}`}
      />

      <div className="mt-auto grid grid-cols-[1fr_2fr] gap-3 pb-[env(safe-area-inset-bottom)]">
        <Button variant="secondary" className="h-20" onClick={onBack}>
          Back
        </Button>
        <Button className="h-20 text-[17px]" onClick={submit} disabled={loading || unsaved.size > 0}>
          {loading ? 'Submitting…' : 'Submit count'}
        </Button>
      </div>
    </div>
  )
}

function ReviewList({
  title,
  empty,
  items,
  onJump,
  detail,
}: {
  title: string
  empty: string
  items: { entry: Entry; index: number }[]
  onJump: (index: number) => void
  detail: (entry: Entry) => string
}) {
  return (
    <section aria-label={title}>
      <h2 className="type-display mb-3 text-[28px]">
        {title} <span className="text-muted">{items.length}</span>
      </h2>
      {items.length === 0 ? (
        <p className="text-muted">{empty}</p>
      ) : (
        <ul className="overflow-hidden rounded-[14px] border border-line bg-surface">
          {items.map(({ entry, index }) => (
            <li key={entry.id} className="border-t border-line first:border-t-0">
              <button type="button" onClick={() => onJump(index)} className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-2">
                <span className="font-bold">{entry.item.name}</span>
                <span className={cn('shrink-0 text-sm', isVariance(entry) ? 'font-bold text-warn' : 'text-muted')}>{detail(entry)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
