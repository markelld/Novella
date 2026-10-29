// Batch scaler math. Runs entirely client-side.
import { convert, formatQuantity, isVolume, toMl, unitLabel, type Unit, type UnitMode } from './units'

export type ScalableLine = { quantity?: number | null; unit?: Unit | null }

/** Batches with a yield scale by cocktail count; anything else by multiplier. */
export type ScaleTarget = { cocktails: number } | { multiplier: number }

export function scaleFactor(yieldCount: number | null | undefined, target: ScaleTarget) {
  if ('multiplier' in target) return Math.max(0, target.multiplier)
  if (!yieldCount || yieldCount <= 0) return 1
  return Math.max(0, target.cocktails) / yieldCount
}

/** Preset chips: half the written yield, the yield, and double. */
export function presetCounts(yieldCount: number) {
  return [...new Set([Math.max(1, Math.round(yieldCount / 2)), yieldCount, yieldCount * 2])]
}

export const MULTIPLIERS = [0.5, 1, 2, 3] as const

/** Total liquid volume of the lines in ml (non-volume units like dashes are ignored). */
export function totalVolumeMl(lines: ScalableLine[], factor = 1) {
  return lines.reduce((sum, line) => {
    if (line.quantity == null || !isVolume(line.unit)) return sum
    return sum + toMl(line.quantity, line.unit) * factor
  }, 0)
}

/** "6.9 L", "233 oz", "750 ml". As written shows litres/ml. */
export function formatVolume(ml: number, mode: UnitMode) {
  const { quantity, unit } = convert(ml, 'ML', mode === 'oz' ? 'oz' : 'ml')
  return `${formatQuantity(quantity, unit)} ${unitLabel(unit!, quantity)}`
}

/** Per-drink pour in ounces, from a batch's total volume and yield. */
export function perDrinkOz(lines: ScalableLine[], yieldCount: number | null | undefined) {
  if (!yieldCount) return null
  const ml = totalVolumeMl(lines)
  if (ml === 0) return null
  return convert(ml / yieldCount, 'ML', 'oz').quantity
}
