import { useQuery } from '@apollo/client/react'
import { useDeferredValue, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Icon } from '../components/Icon'
import { Badge, ButtonLink, Card, Chip, ChipRow, EmptyState, Eyebrow, Loading, PageTitle, SectionHeading, Sheet, Button } from '../components/ui'
import { graphql } from '../gql'
import type { BookQuery, BuildStyle, Section } from '../gql/graphql'
import { useMe } from '../lib/auth'
import { cn } from '../lib/cn'
import { formatPrice, SECTION_LABEL, SECTIONS, STATUS_BADGE, STYLE_LABEL } from '../lib/labels'
import { formatFraction } from '../lib/units'

const BookDocument = graphql(`
  query Book($search: String, $includeRetired: Boolean) {
    cocktails: recipes(kind: COCKTAIL, search: $search, includeRetired: $includeRetired) {
      id
      slug
      name
      section
      status
      baseSpirit
      description
      priceCents
      onMenu
      defaultBuild {
        id
        style
        glass
        ice
        volumeOz
      }
    }
    batches: recipes(kind: BATCH) {
      id
      slug
      name
    }
  }
`)

type Cocktail = BookQuery['cocktails'][number]
type Filters = { spirit: string[]; style: BuildStyle[]; ice: string[] }
const NO_FILTERS: Filters = { spirit: [], style: [], ice: [] }


export default function BookPage() {
  const { isManager, isStaff } = useMe()
  const [params, setParams] = useSearchParams()
  const search = params.get('q') ?? ''
  const section = (params.get('section') as Section | null) ?? null
  // Staff only: retired recipes are hidden from everyone else.
  const retired = isStaff && params.get('retired') === '1'
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [filtersOpen, setFiltersOpen] = useState(false)

  // Keep showing the last results while the next search loads.
  const deferredSearch = useDeferredValue(search)
  const { data, previousData, loading } = useQuery(BookDocument, {
    variables: { search: deferredSearch || null, includeRetired: retired },
  })
  const results = data ?? previousData

  const setParam = (key: string, value: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )

  const options = useMemo(() => filterOptions(results?.cocktails ?? []), [results])
  const cocktails = (results?.cocktails ?? []).filter(
    (c) => (retired ? c.status === 'RETIRED' : !section || c.section === section) && matchesFilters(c, filters),
  )
  const activeFilterCount = filters.spirit.length + filters.style.length + filters.ice.length

  return (
    <>
      <PageTitle
        eyebrow="Fall 2026 builds"
        actions={
          isManager && (
            <ButtonLink to="/recipes/new" variant="secondary" size="sm">
              <Icon name="plus" size={18} /> New recipe
            </ButtonLink>
          )
        }
      >
        The Book
      </PageTitle>

      <div className="mb-4 flex gap-2">
        <label className="relative block flex-1">
          <span className="sr-only">Search drinks, spirits and ingredients</span>
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(event) => setParam('q', event.target.value || null)}
            placeholder="Search drinks or ingredients"
            className="h-[50px] w-full rounded-[10px] border border-line bg-surface pr-4 pl-12 text-ink placeholder:text-muted"
          />
        </label>
        <Button variant="secondary" className="h-[50px] nav:hidden" onClick={() => setFiltersOpen(true)}>
          <Icon name="filter" size={18} />
          Filters{activeFilterCount > 0 && ` (${activeFilterCount})`}
        </Button>
      </div>

      <ChipRow className="mb-6" role="group" aria-label="Section">
        <Chip active={!section && !retired} onClick={() => setParams({}, { replace: true })}>
          All
        </Chip>
        {SECTIONS.map((s) => (
          <Chip
            key={s}
            active={section === s && !retired}
            onClick={() => setParams(search ? { q: search, section: s } : { section: s }, { replace: true })}
          >
            {SECTION_LABEL[s]}
          </Chip>
        ))}
        {isStaff && (
          <Chip active={retired} onClick={() => setParams(search ? { q: search, retired: '1' } : { retired: '1' }, { replace: true })}>
            Retired
          </Chip>
        )}
      </ChipRow>

      <div className="nav:grid nav:grid-cols-[220px_1fr] nav:gap-10">
        <aside className="hidden nav:block" aria-label="Filters">
          <FilterControls options={options} filters={filters} onChange={setFilters} />
        </aside>

        <section aria-label="Cocktails" aria-busy={loading}>
          {!results ? (
            <Loading />
          ) : cocktails.length === 0 ? (
            <EmptyState>Nothing matches. Try another search or clear the filters.</EmptyState>
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
              {cocktails.map((cocktail) => (
                <li key={cocktail.id}>
                  <CocktailCard cocktail={cocktail} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {results && results.batches.length > 0 && (
        <section className="mt-14" aria-labelledby="batching-heading">
          <SectionHeading id="batching-heading">Batching for service</SectionHeading>
          <ul className="grid gap-2 sm:grid-cols-2 nav:grid-cols-3">
            {results.batches.map((batch) => (
              <li key={batch.id}>
                <Link
                  to={`/recipes/${batch.slug}`}
                  className="flex min-h-14 items-center justify-between gap-3 rounded-[14px] border border-line px-5 py-3 font-bold hover:bg-surface"
                >
                  {batch.name}
                  <Icon name="arrowRight" size={18} className="shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Sheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filters"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setFilters(NO_FILTERS)}>
              Clear
            </Button>
            <Button className="flex-1" onClick={() => setFiltersOpen(false)}>
              Show {cocktails.length} {cocktails.length === 1 ? 'drink' : 'drinks'}
            </Button>
          </div>
        }
      >
        <FilterControls options={options} filters={filters} onChange={setFilters} />
      </Sheet>
    </>
  )
}

function CocktailCard({ cocktail }: { cocktail: Cocktail }) {
  const build = cocktail.defaultBuild
  const badge = STATUS_BADGE[cocktail.status]
  const price = formatPrice(cocktail.priceCents)
  const pour = [build?.volumeOz != null && `~${formatFraction(build.volumeOz)} oz`, build?.glass].filter(Boolean).join(' · ')

  return (
    <Link to={`/recipes/${cocktail.slug}`} className="group block h-full">
      <Card className="flex h-full flex-col transition-colors group-hover:bg-surface-2">
        <div className="mb-3 flex items-start justify-between gap-3">
          <Eyebrow className="min-w-0 truncate">{cocktail.baseSpirit ?? '—'}</Eyebrow>
          <div className="flex shrink-0 gap-1.5">
            {cocktail.onMenu && <Badge>On the menu</Badge>}
            {badge ? (
              <Badge tone={badge.tone}>{badge.label}</Badge>
            ) : (
              cocktail.section && <Badge>{SECTION_LABEL[cocktail.section]}</Badge>
            )}
          </div>
        </div>
        <h3 className="type-display mb-2 text-[26px]">{cocktail.name}</h3>
        {cocktail.description && <p className="mb-4 whitespace-pre-line text-muted italic">{cocktail.description}</p>}
        {(price || pour) && (
          <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3 text-sm">
            <span className="font-bold">{price}</span>
            <span className="text-muted">{pour}</span>
          </div>
        )}
      </Card>
    </Link>
  )
}

/* ── Filters ─────────────────────────────────────────────── */

type FilterOptions = { spirit: string[]; style: BuildStyle[]; ice: string[] }

function filterOptions(cocktails: Cocktail[]): FilterOptions {
  const unique = <T,>(values: (T | null | undefined)[]) => [...new Set(values.filter((v): v is T => v != null))].sort()
  return {
    spirit: unique(cocktails.map((c) => c.baseSpirit)),
    style: unique(cocktails.map((c) => c.defaultBuild?.style)),
    ice: unique(cocktails.map((c) => c.defaultBuild?.ice)),
  }
}

function matchesFilters(cocktail: Cocktail, filters: Filters) {
  const build = cocktail.defaultBuild
  return (
    (filters.spirit.length === 0 || filters.spirit.includes(cocktail.baseSpirit ?? '')) &&
    (filters.style.length === 0 || (!!build?.style && filters.style.includes(build.style))) &&
    (filters.ice.length === 0 || filters.ice.includes(build?.ice ?? ''))
  )
}

function FilterControls({ options, filters, onChange }: { options: FilterOptions; filters: Filters; onChange: (f: Filters) => void }) {
  const toggle = <K extends keyof Filters>(key: K, value: Filters[K][number]) => {
    const current = filters[key] as string[]
    onChange({ ...filters, [key]: current.includes(value) ? current.filter((v) => v !== value) : [...current, value] })
  }
  const groups: { key: keyof Filters; title: string; values: string[]; label: (v: string) => string }[] = [
    { key: 'spirit', title: 'Base spirit', values: options.spirit, label: (v) => v },
    { key: 'style', title: 'Service style', values: options.style, label: (v) => STYLE_LABEL[v as BuildStyle] },
    { key: 'ice', title: 'Ice', values: options.ice, label: (v) => v },
  ]

  return (
    <div className="flex flex-col gap-6">
      {groups.map(
        (group) =>
          group.values.length > 0 && (
            <fieldset key={group.key}>
              <legend className="eyebrow mb-2">{group.title}</legend>
              <div className="flex flex-wrap gap-2 nav:flex-col nav:gap-1">
                {group.values.map((value) => {
                  const active = (filters[group.key] as string[]).includes(value)
                  return (
                    <Chip
                      key={value}
                      active={active}
                      onClick={() => toggle(group.key, value as never)}
                      className={cn('nav:h-11 nav:justify-start nav:rounded-[10px] nav:border-transparent', active && 'nav:border-ink')}
                    >
                      {group.label(value)}
                    </Chip>
                  )
                })}
              </div>
            </fieldset>
          ),
      )}
    </div>
  )
}
