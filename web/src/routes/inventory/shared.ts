import type { InventoryCategory, InventoryUnit } from '../../gql/graphql'

export const CATEGORY_LABEL: Record<InventoryCategory, string> = {
  SPIRITS: 'Spirits',
  LIQUEURS: 'Liqueurs & vermouth',
  WINE_BEER: 'Wine & beer',
  BATCHES: 'Batches',
  PREPS: 'Preps',
  PRODUCE: 'Produce',
  SUPPLIES: 'Supplies',
}

export const CATEGORIES = Object.keys(CATEGORY_LABEL) as InventoryCategory[]

export const UNIT_LABEL: Record<InventoryUnit, string> = { BTL: 'btl', L: 'L', CASE: 'case', EA: 'ea' }
export const UNITS = Object.keys(UNIT_LABEL) as InventoryUnit[]

/** 2.8 → "2.8", 4 → "4", 0.25 → "0.25". */
export function formatCount(value: number | null | undefined) {
  if (value == null) return '—'
  return Number(value.toFixed(2)).toString()
}

export function formatDate(iso: string | null | undefined) {
  if (!iso) return null
  return new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
}
