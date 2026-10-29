import type { BuildKind, BuildStyle, RecipeStatus, Section } from '../gql/graphql'

export const SECTION_LABEL: Record<Section, string> = {
  ROTATING: 'Rotating',
  CLASSICS: 'Novela Classics',
  CARBONATED: 'Carbonated',
  CALL: 'Call Classics',
}

/** Singular, for eyebrows: "Novela Classic · Gin or Mezcal". */
export const SECTION_SINGULAR: Record<Section, string> = {
  ROTATING: 'Rotating',
  CLASSICS: 'Novela Classic',
  CARBONATED: 'Carbonated',
  CALL: 'Call Classic',
}

export const SECTIONS = Object.keys(SECTION_LABEL) as Section[]

export const STYLE_LABEL: Record<BuildStyle, string> = {
  SHAKEN: 'Shaken',
  STIRRED: 'Stirred',
  BUILT: 'Built',
  FREEZER_DOOR: 'Freezer door',
  DRAFT: 'Draft',
}

export const BUILD_KIND_LABEL: Record<BuildKind, string> = {
  SERVICE: 'Service',
  FULL: 'Full',
  DRAFT: 'Draft',
  BATCH: 'Batch',
}

/** The recipe page's build toggle, in this order: Service · Draft · Full. */
export const COCKTAIL_BUILD_ORDER: BuildKind[] = ['SERVICE', 'DRAFT', 'FULL']
export const BUILD_TOGGLE_LABEL: Record<BuildKind, string> = {
  ...BUILD_KIND_LABEL,
  FULL: 'Full build (from scratch)',
}

export const BUILD_HINT: Record<BuildKind, string> = {
  SERVICE: 'How it goes out on shift.',
  FULL: 'The complete build from scratch, for training or when the batch runs out.',
  DRAFT: 'The keg build for draft service.',
  BATCH: 'Make ahead for service.',
}

/** Statuses that get a badge. Active recipes show their section instead. */
export const STATUS_BADGE: Partial<Record<RecipeStatus, { label: string; tone: 'warn' | 'neutral' }>> = {
  IN_DEVELOPMENT: { label: 'In R&D', tone: 'warn' },
  NEEDS_SPEC: { label: 'Needs spec', tone: 'warn' },
  RETIRED: { label: 'Retired', tone: 'neutral' },
}

export function formatPrice(cents: number | null | undefined) {
  if (cents == null) return null
  return `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`
}

/** Splits method text into numbered steps, one sentence each. */
export function methodSteps(instructions: string | null | undefined) {
  if (!instructions) return []
  return instructions
    .split(/(?<=[.!?])\s+(?=[A-Z0-9])|\n+/)
    .map((step) => step.trim())
    .filter(Boolean)
}
