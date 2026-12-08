import { useQuery } from '@apollo/client/react'
import { useDeferredValue, useState, type ReactNode } from 'react'
import { Icon } from '../../components/Icon'
import { Badge, Button, ButtonLink, Chip, ChipRow, EmptyState, Eyebrow, Loading, PageTitle } from '../../components/ui'
import { graphql } from '../../gql'
import type { InventoryCategory, InventoryItemFieldsFragment } from '../../gql/graphql'
import { useMe } from '../../lib/auth'
import { cn } from '../../lib/cn'
import { ItemSheet } from './ItemSheet'
import { CATEGORIES, CATEGORY_LABEL, formatCount, formatDate, UNIT_LABEL } from './shared'

const InventoryDocument = graphql(`
  query Inventory($category: InventoryCategory, $search: String) {
    inventoryItems(category: $category, search: $search) {
      ...InventoryItemFields
    }
    inventorySummary {
      belowParCount
      openCountsCount
      lastCount {
        id
        submittedAt
        user {
          id
          name
        }
      }
    }
  }

  fragment InventoryItemFields on InventoryItem {
    id
    name
    category
    unit
    par
    onHand
    location
    vendor
    belowPar
    recipe {
      id
      name
    }
  }
`)

type Item = InventoryItemFieldsFragment

export default function InventoryPage() {
  const { isManager } = useMe()
  const [category, setCategory] = useState<InventoryCategory | null>(null)
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const { data, previousData } = useQuery(InventoryDocument, {
    variables: { category, search: deferredSearch || null },
  })
  const results = data ?? previousData
  // undefined = closed, null = new item.
  const [editing, setEditing] = useState<Item | null | undefined>(undefined)

  const summary = results?.inventorySummary
  const items = results?.inventoryItems ?? []
  const lastCount = summary?.lastCount

  return (
    <>
      <PageTitle
        eyebrow="Staff"
        actions={
          <>
            <ButtonLink to="/count" size="sm">
              <Icon name="clipboard" size={18} /> Start count
            </ButtonLink>
            {isManager && (
              <>
                <Button variant="secondary" size="sm" onClick={() => setEditing(null)}>
                  <Icon name="plus" size={18} /> Add item
                </Button>
                <ButtonLink to="/inventory/order-sheet" variant="secondary" size="sm">
                  Build order sheet
                </ButtonLink>
              </>
            )}
          </>
        }
      >
        Inventory
      </PageTitle>

      <div className="mb-8 grid grid-cols-2 gap-3 nav:grid-cols-4">
        <SummaryTile label="Below par">
          <span className={cn('type-display text-[44px]', summary?.belowParCount ? 'text-warn' : '')}>{summary?.belowParCount ?? '—'}</span>
        </SummaryTile>
        <SummaryTile label="Last full count">
          {lastCount ? (
            <span className="text-[18px] leading-tight font-bold">
              {formatDate(lastCount.submittedAt)}
              <span className="block text-sm font-normal text-muted">by {lastCount.user.name}</span>
            </span>
          ) : (
            <span className="text-muted">None yet</span>
          )}
        </SummaryTile>
        <SummaryTile label="Open counts">
          <span className="type-display text-[44px]">{summary?.openCountsCount ?? '—'}</span>
        </SummaryTile>
        <SummaryTile label="Preps expiring">
          <span className="text-sm text-muted">Coming later</span>
        </SummaryTile>
      </div>

      <label className="relative mb-4 block">
        <span className="sr-only">Search inventory</span>
        <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search items, locations, vendors"
          className="h-[50px] w-full rounded-[10px] border border-line bg-surface pr-4 pl-12 text-ink placeholder:text-muted"
        />
      </label>

      <ChipRow className="mb-6" role="group" aria-label="Category">
        <Chip active={!category} onClick={() => setCategory(null)}>
          All
        </Chip>
        {CATEGORIES.map((c) => (
          <Chip key={c} active={category === c} onClick={() => setCategory(c)}>
            {CATEGORY_LABEL[c]}
          </Chip>
        ))}
      </ChipRow>

      {!results ? (
        <Loading />
      ) : items.length === 0 ? (
        <EmptyState>No items here.</EmptyState>
      ) : (
        <>
          <PhoneList items={items} onEdit={isManager ? setEditing : undefined} />
          <DesktopTable items={items} onEdit={isManager ? setEditing : undefined} />
        </>
      )}

      {isManager && <ItemSheet item={editing} onClose={() => setEditing(undefined)} />}
    </>
  )
}

function SummaryTile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-[112px] flex-col justify-between gap-2 rounded-[14px] border border-line bg-surface px-4 py-3">
      <Eyebrow>{label}</Eyebrow>
      <div>{children}</div>
    </div>
  )
}

function StatusBadge({ item }: { item: Item }) {
  return item.belowPar ? <Badge tone="warn">Below par</Badge> : <Badge>OK</Badge>
}

function PhoneList({ items, onEdit }: { items: Item[]; onEdit?: (item: Item) => void }) {
  return (
    <ul className="overflow-hidden rounded-[14px] border border-line bg-surface nav:hidden">
      {items.map((item) => {
        const body = (
          <>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{item.name}</span>
              <span className="block text-sm text-muted">
                {[item.location, `par ${formatCount(item.par)}`].filter(Boolean).join(' · ')}
              </span>
              {item.belowPar && (
                <span className="mt-1 block">
                  <StatusBadge item={item} />
                </span>
              )}
            </span>
            <span className="shrink-0 text-right">
              <span className="type-display block text-[26px]">{formatCount(item.onHand)}</span>
              <span className="block text-xs text-muted">{UNIT_LABEL[item.unit]} in stock</span>
            </span>
          </>
        )
        return (
          <li key={item.id} className="border-t border-line first:border-t-0">
            {onEdit ? (
              <button type="button" onClick={() => onEdit(item)} className="flex min-h-16 w-full items-center gap-4 px-4 py-3 text-left hover:bg-surface-2">
                {body}
              </button>
            ) : (
              <div className="flex min-h-16 items-center gap-4 px-4 py-3">{body}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function DesktopTable({ items, onEdit }: { items: Item[]; onEdit?: (item: Item) => void }) {
  return (
    <div className="hidden overflow-x-auto rounded-[14px] border border-line nav:block">
      <table className="w-full min-w-[760px] text-left">
        <thead className="bg-surface">
          <tr className="eyebrow">
            {['Item', 'Category', 'In stock', 'Par', 'Location', 'Status', 'Vendor'].map((heading) => (
              <th key={heading} scope="col" className={cn('px-4 py-3 font-bold', ['In stock', 'Par'].includes(heading) && 'text-right')}>
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className={cn('border-t border-line', onEdit && 'cursor-pointer hover:bg-surface')} onClick={onEdit && (() => onEdit(item))}>
              <th scope="row" className="px-4 py-3 font-bold">
                {onEdit ? (
                  <button type="button" onClick={() => onEdit(item)} className="text-left underline-offset-4 hover:underline">
                    {item.name}
                  </button>
                ) : (
                  item.name
                )}
              </th>
              <td className="px-4 py-3 text-muted">{CATEGORY_LABEL[item.category]}</td>
              <td className="px-4 py-3 text-right font-bold tabular-nums">
                {formatCount(item.onHand)} <span className="font-normal text-muted">{UNIT_LABEL[item.unit]}</span>
              </td>
              <td className="px-4 py-3 text-right tabular-nums">{formatCount(item.par)}</td>
              <td className="px-4 py-3">{item.location ?? '—'}</td>
              <td className="px-4 py-3">
                <StatusBadge item={item} />
              </td>
              <td className="px-4 py-3 text-muted">{item.vendor ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
