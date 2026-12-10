import { describe, expect, it } from 'vitest'
import type { InventoryCategory } from '../../gql/graphql'
import { categoryProgress, nextUncounted, visibleEntries } from './countList'

const entry = (name: string, category: InventoryCategory, quantity: number | null = null) => ({ quantity, item: { name, category } })

// Count order (A to Z), categories interleaved like a real count.
const entries = [
  entry('Aperol', 'LIQUEURS', 3),
  entry('Campari', 'LIQUEURS'),
  entry('Letherbee Gin', 'SPIRITS', 2),
  entry('Lemon Juice', 'PREPS'),
  entry('Rittenhouse Rye', 'SPIRITS'),
  entry('Yola Mezcal', 'SPIRITS'),
]

describe('categoryProgress', () => {
  it('counts per category in inventory order, skipping categories the count lacks', () => {
    expect(categoryProgress(entries)).toEqual([
      { category: 'SPIRITS', counted: 1, total: 3 },
      { category: 'LIQUEURS', counted: 1, total: 2 },
      { category: 'PREPS', counted: 0, total: 1 },
    ])
  })
})

describe('visibleEntries', () => {
  const names = (rows: { entry: { item: { name: string } } }[]) => rows.map((r) => r.entry.item.name)

  it('filters by category and to-count / counted, keeping each row’s place in the count', () => {
    const rows = visibleEntries(entries, { category: 'SPIRITS', show: 'todo', search: '' })
    expect(names(rows)).toEqual(['Rittenhouse Rye', 'Yola Mezcal'])
    expect(rows.map((r) => r.index)).toEqual([4, 5])
    expect(names(visibleEntries(entries, { category: null, show: 'done', search: '' }))).toEqual(['Aperol', 'Letherbee Gin'])
  })

  it('searches names, ignoring case', () => {
    expect(names(visibleEntries(entries, { category: null, show: 'todo', search: '  MEZ ' }))).toEqual(['Yola Mezcal'])
  })
})

describe('nextUncounted', () => {
  it('moves to the next uncounted item in the same category', () => {
    expect(nextUncounted(entries, 4, 'SPIRITS')).toBe(5)
  })

  it('wraps round to the top, and skips the item being saved', () => {
    expect(nextUncounted(entries, 5, 'SPIRITS')).toBe(4)
    expect(nextUncounted(entries, 5, null)).toBe(1)
  })

  it('is null once the category is done', () => {
    expect(nextUncounted(entries, 3, 'PREPS')).toBeNull()
  })

  it('finds the first with from = -1', () => {
    expect(nextUncounted(entries, -1, 'SPIRITS')).toBe(4)
  })
})
