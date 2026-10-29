import { describe, expect, it } from 'vitest'
import { formatVolume, perDrinkOz, presetCounts, scaleFactor, totalVolumeMl } from './scale'
import { formatAmount } from './units'

const negroniBatch = [
  { quantity: 1750, unit: 'ML' as const },
  { quantity: 1750, unit: 'ML' as const },
  { quantity: 1750, unit: 'ML' as const },
  { quantity: 1.65, unit: 'L' as const },
  { quantity: 20, unit: 'DROPS' as const },
]

describe('scaleFactor', () => {
  it('scales by cocktail count against the yield', () => {
    expect(scaleFactor(67, { cocktails: 67 })).toBe(1)
    expect(scaleFactor(67, { cocktails: 134 })).toBe(2)
    expect(scaleFactor(40, { cocktails: 10 })).toBe(0.25)
  })

  it('uses the multiplier when there is no yield', () => {
    expect(scaleFactor(null, { multiplier: 3 })).toBe(3)
    expect(scaleFactor(null, { multiplier: 0.5 })).toBe(0.5)
  })

  it('never goes negative', () => {
    expect(scaleFactor(67, { cocktails: -5 })).toBe(0)
  })

  it('falls back to 1× when a count is asked of a batch with no yield', () => {
    expect(scaleFactor(null, { cocktails: 30 })).toBe(1)
  })
})

describe('presetCounts', () => {
  it('offers half, the yield and double', () => {
    expect(presetCounts(67)).toEqual([34, 67, 134])
  })

  it('never offers zero', () => {
    expect(presetCounts(1)).toEqual([1, 2])
  })
})

describe('totals', () => {
  it('adds up liquid volume and ignores drops', () => {
    expect(totalVolumeMl(negroniBatch)).toBeCloseTo(6900)
    expect(totalVolumeMl(negroniBatch, 0.5)).toBeCloseTo(3450)
  })

  it('formats total yield in the chosen units', () => {
    expect(formatVolume(6900, 'ml')).toBe('6.9 L')
    expect(formatVolume(6900, 'asWritten')).toBe('6.9 L')
    expect(formatVolume(750, 'ml')).toBe('750 ml')
    expect(formatVolume(29.5735 * 12, 'oz')).toBe('12 oz')
  })

  it('works out the per-drink pour', () => {
    expect(perDrinkOz(negroniBatch, 67)).toBeCloseTo(3.48, 2)
    expect(perDrinkOz(negroniBatch, null)).toBeNull()
  })
})

describe('scaled spec rows', () => {
  it('scales a batch to a cocktail count and converts units', () => {
    const factor = scaleFactor(67, { cocktails: 134 })
    expect(formatAmount(negroniBatch[0], 'asWritten', factor)).toBe('3500 ml')
    expect(formatAmount(negroniBatch[0], 'ml', factor)).toBe('3.5 L')
    expect(formatAmount(negroniBatch[3], 'asWritten', factor)).toBe('3.3 L')
    expect(formatAmount(negroniBatch[4], 'ml', factor)).toBe('40 drops')
  })
})
