import { describe, expect, it } from 'vitest'
import { convert, formatAmount, formatFraction, ML_PER_OZ } from './units'

describe('convert', () => {
  it('leaves everything alone as written', () => {
    expect(convert(1.5, 'OZ', 'asWritten')).toEqual({ quantity: 1.5, unit: 'OZ' })
  })

  it('converts oz to ml', () => {
    expect(convert(1, 'OZ', 'ml').quantity).toBeCloseTo(29.5735)
    expect(convert(1, 'OZ', 'ml').unit).toBe('ML')
  })

  it('converts ml and L to oz', () => {
    expect(convert(ML_PER_OZ, 'ML', 'oz')).toEqual({ quantity: 1, unit: 'OZ' })
    expect(convert(1, 'L', 'oz').quantity).toBeCloseTo(33.814, 3)
  })

  it('shows 1000 ml and up as litres', () => {
    expect(convert(1750, 'ML', 'ml')).toEqual({ quantity: 1.75, unit: 'L' })
    expect(convert(999, 'ML', 'ml')).toEqual({ quantity: 999, unit: 'ML' })
    expect(convert(40, 'OZ', 'ml').unit).toBe('L')
  })

  it.each(['TSP', 'BS', 'DASH', 'DROPS', 'SPRAYS'] as const)('never converts %s', (unit) => {
    expect(convert(2, unit, 'ml')).toEqual({ quantity: 2, unit })
    expect(convert(2, unit, 'oz')).toEqual({ quantity: 2, unit })
  })
})

describe('formatFraction', () => {
  it.each([
    [0.75, '¾'],
    [1.5, '1½'],
    [0.25, '¼'],
    [2, '2'],
    [0.125, '⅛'],
    [2.3, '2.3'],
  ])('%d → %s', (value, expected) => {
    expect(formatFraction(value)).toBe(expected)
  })
})

describe('formatAmount', () => {
  it('formats spec amounts', () => {
    expect(formatAmount({ quantity: 1.5, unit: 'OZ' })).toBe('1½ oz')
    expect(formatAmount({ quantity: 2, unit: 'DASH' })).toBe('2 dashes')
    expect(formatAmount({ quantity: 1, unit: 'DASH' })).toBe('1 dash')
    expect(formatAmount({ quantity: 1750, unit: 'ML' })).toBe('1750 ml')
  })

  it('shows heavy pours as "1+ oz"', () => {
    expect(formatAmount({ quantity: 1, unit: 'OZ', heavy: true })).toBe('1+ oz')
  })

  it('drops the heavy marker once scaled', () => {
    expect(formatAmount({ quantity: 1, unit: 'OZ', heavy: true }, 'asWritten', 2)).toBe('2 oz')
  })

  it('converts and scales together', () => {
    expect(formatAmount({ quantity: 1750, unit: 'ML' }, 'ml', 2)).toBe('3.5 L')
    expect(formatAmount({ quantity: 1, unit: 'OZ' }, 'ml')).toBe('29.6 ml')
  })

  it('handles lines without a quantity', () => {
    expect(formatAmount({ quantity: null, unit: null })).toBe('Top')
  })
})
