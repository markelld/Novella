import type { InventoryCategory } from '../../gql/graphql'
import { CATEGORIES } from '../inventory/shared'

type CountedEntry = { quantity?: number | null; item: { name: string; category: InventoryCategory } }

export type Show = 'todo' | 'done'

const counted = (entry: CountedEntry) => entry.quantity != null
const inCategory = (entry: CountedEntry, category: InventoryCategory | null) => !category || entry.item.category === category

/** Progress per category, in the inventory's category order, for categories this count has. */
export function categoryProgress(entries: CountedEntry[]) {
  return CATEGORIES.flatMap((category) => {
    const items = entries.filter((e) => e.item.category === category)
    return items.length ? [{ category, counted: items.filter(counted).length, total: items.length }] : []
  })
}

/** The list rows: entries (with their position in the count) matching the category, tab and search. */
export function visibleEntries<E extends CountedEntry>(
  entries: E[],
  { category, show, search }: { category: InventoryCategory | null; show: Show; search: string },
) {
  const term = search.trim().toLowerCase()
  return entries
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => inCategory(entry, category))
    .filter(({ entry }) => (show === 'done' ? counted(entry) : !counted(entry)))
    .filter(({ entry }) => !term || entry.item.name.toLowerCase().includes(term))
}

/**
 * The next uncounted entry in the category after `from`, wrapping round to the
 * top; null when the category is done. `from` itself never counts (it's the one
 * being saved). Pass from = -1 to get the first.
 */
export function nextUncounted(entries: CountedEntry[], from: number, category: InventoryCategory | null) {
  for (let step = 1; step <= entries.length; step++) {
    const index = (from + step) % entries.length
    if (index !== from && !counted(entries[index]) && inCategory(entries[index], category)) return index
  }
  return null
}
