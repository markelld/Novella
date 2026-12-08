// @vitest-environment jsdom
import { MockedProvider } from '@apollo/client/testing/react'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { MeQuery } from '../../lib/auth'
import { CocktailDetail } from './CocktailDetail'
import type { Build, Recipe } from './queries'

afterEach(cleanup)

const build = (id: string, kind: Build['kind'], lines: [number, string][], extra: Partial<Build> = {}): Build => ({
  __typename: 'Build',
  id,
  kind,
  label: null,
  yieldCount: null,
  volumeOz: 4.5,
  style: 'FREEZER_DOOR',
  glass: 'Rocks',
  ice: 'XL Cube',
  garnish: 'Half Orange Wheel',
  instructions: null,
  notes: null,
  lines: lines.map(([quantity, ingredient], i) => ({
    __typename: 'BuildLine',
    id: `${id}-${i}`,
    quantity,
    heavy: false,
    unit: 'OZ',
    ingredient,
    note: null,
    linkedRecipe: null,
  })),
  ...extra,
})

// Builds arrive Full first to prove the page doesn't just take the first one.
const negroni: Recipe = {
  __typename: 'Recipe',
  id: '1',
  slug: 'negroni',
  name: 'Negroni',
  kind: 'COCKTAIL',
  section: 'CLASSICS',
  status: 'ACTIVE',
  baseSpirit: 'Gin or Mezcal',
  description: null,
  priceCents: 1500,
  onMenu: false,
  shelfLife: null,
  photoUrl: null,
  defaultBuild: { __typename: 'Build', id: 'service' },
  builds: [
    build('full', 'FULL', [[1.25, 'Letherbee Gin or Yola Mezcal'], [0.5, 'Punt e Mes']], { glass: 'Coupe' }),
    build('service', 'SERVICE', [[3.5, 'Batch']]),
  ],
  usedIn: [],
  linkedRecipes: [],
}

function renderNegroni() {
  return render(
    <MockedProvider mocks={[{ request: { query: MeQuery }, result: { data: { me: null } } }]}>
      <MemoryRouter>
        <CocktailDetail recipe={negroni} staff={null} />
      </MemoryRouter>
    </MockedProvider>,
  )
}

const spec = () => screen.getByRole('region', { name: 'Spec' })

describe('CocktailDetail', () => {
  it('opens on the service build, ordered Service · Full build (from scratch)', () => {
    renderNegroni()
    const toggle = screen.getByRole('radiogroup', { name: 'Build' })
    expect(within(toggle).getAllByRole('radio').map((r) => r.textContent)).toEqual(['Service', 'Full build (from scratch)'])
    expect(within(toggle).getByRole('radio', { checked: true }).textContent).toBe('Service')
    expect(within(spec()).getByText('Batch')).toBeTruthy()
    expect(within(spec()).queryByText('Punt e Mes')).toBeNull()
  })

  it('opens on Service again after switching to Full, and the meta strip stays on Service', () => {
    renderNegroni()
    fireEvent.click(screen.getByRole('radio', { name: 'Full build (from scratch)' }))
    expect(within(spec()).getByText('Punt e Mes')).toBeTruthy()
    expect(screen.getAllByText('Rocks').length).toBeGreaterThan(0) // meta strip: service glass
    expect(within(spec()).getByText('Coupe')).toBeTruthy() // the full build's glass, called out in the spec

    cleanup()
    renderNegroni()
    const toggle = screen.getByRole('radiogroup', { name: 'Build' })
    expect(within(toggle).getByRole('radio', { checked: true }).textContent).toBe('Service')
  })
})
