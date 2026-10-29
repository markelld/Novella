// Unit conversion and amount formatting for specs and the batch scaler.
// Only liquid volumes convert (oz, ml, L). tsp, BS, dash, drops and sprays
// are left exactly as written.

export type Unit = 'OZ' | 'ML' | 'L' | 'TSP' | 'BS' | 'DASH' | 'DROPS' | 'SPRAYS'
export type UnitMode = 'asWritten' | 'oz' | 'ml'

export const ML_PER_OZ = 29.5735

const VOLUME_ML: Partial<Record<Unit, number>> = { OZ: ML_PER_OZ, ML: 1, L: 1000 }

export function isVolume(unit: Unit | null | undefined): unit is 'OZ' | 'ML' | 'L' {
  return !!unit && unit in VOLUME_ML
}

export function toMl(quantity: number, unit: 'OZ' | 'ML' | 'L') {
  return quantity * VOLUME_ML[unit]!
}

/** Converts a volume into the requested mode; non-volume units pass through. */
export function convert(quantity: number, unit: Unit | null | undefined, mode: UnitMode): { quantity: number; unit: Unit | null } {
  if (mode === 'asWritten' || !isVolume(unit)) return { quantity, unit: unit ?? null }
  const ml = toMl(quantity, unit)
  if (mode === 'oz') return { quantity: ml / ML_PER_OZ, unit: 'OZ' }
  // Big volumes read better in litres.
  return ml >= 1000 ? { quantity: ml / 1000, unit: 'L' } : { quantity: ml, unit: 'ML' }
}

const FRACTIONS: [number, string][] = [
  [0.125, '⅛'],
  [0.25, '¼'],
  [1 / 3, '⅓'],
  [0.375, '⅜'],
  [0.5, '½'],
  [0.625, '⅝'],
  [2 / 3, '⅔'],
  [0.75, '¾'],
  [0.875, '⅞'],
]

function trimDecimals(value: number, places: number) {
  return Number(value.toFixed(places)).toString()
}

/** 0.75 → "¾", 1.5 → "1½", 2.3 → "2.3". Used for ounces and teaspoons. */
export function formatFraction(value: number) {
  const whole = Math.floor(value + 1e-9)
  const rest = value - whole
  if (rest < 0.01) return String(whole)
  const match = FRACTIONS.find(([fraction]) => Math.abs(rest - fraction) < 0.01)
  if (match) return `${whole || ''}${match[1]}`
  return trimDecimals(value, 2)
}

export function formatQuantity(quantity: number, unit: Unit | null) {
  switch (unit) {
    case 'OZ':
    case 'TSP':
    case 'BS':
      return formatFraction(quantity)
    case 'ML':
      return quantity >= 100 ? String(Math.round(quantity)) : trimDecimals(quantity, 1)
    case 'L':
      return trimDecimals(quantity, 2)
    default:
      // Dashes, drops, sprays: whole numbers, or one decimal when scaled.
      return trimDecimals(quantity, 1)
  }
}

const UNIT_LABEL: Record<Unit, [singular: string, plural: string]> = {
  OZ: ['oz', 'oz'],
  ML: ['ml', 'ml'],
  L: ['L', 'L'],
  TSP: ['tsp', 'tsp'],
  BS: ['BS', 'BS'],
  DASH: ['dash', 'dashes'],
  DROPS: ['drop', 'drops'],
  SPRAYS: ['spray', 'sprays'],
}

export function unitLabel(unit: Unit, quantity: number) {
  const [singular, plural] = UNIT_LABEL[unit]
  return Math.abs(quantity - 1) < 1e-9 ? singular : plural
}

/** The amount column of a spec row: "1½ oz", "1+ oz", "750 ml", "2 dashes", "Top". */
export function formatAmount(line: { quantity?: number | null; unit?: Unit | null; heavy?: boolean }, mode: UnitMode = 'asWritten', scale = 1) {
  if (line.quantity == null) return line.unit ? UNIT_LABEL[line.unit][1] : 'Top'
  const { quantity, unit } = convert(line.quantity * scale, line.unit, mode)
  // A heavy pour is "at least this much" on a single drink; scaled up it's just an amount.
  if (line.heavy && scale === 1 && unit) return `${formatQuantity(quantity, unit)}+ ${unitLabel(unit, quantity)}`
  return unit ? `${formatQuantity(quantity, unit)} ${unitLabel(unit, quantity)}` : formatQuantity(quantity, null)
}
