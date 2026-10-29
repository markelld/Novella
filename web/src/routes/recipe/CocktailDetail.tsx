import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { Badge, Button, ButtonLink, EmptyState, MetaStrip, PhotoPlaceholder, SectionHeading, Segmented, SpecRow } from '../../components/ui'
import type { BuildKind } from '../../gql/graphql'
import { useMe } from '../../lib/auth'
import { BUILD_HINT, BUILD_KIND_LABEL, formatPrice, SECTION_LABEL, SECTION_SINGULAR, STATUS_BADGE, STYLE_LABEL } from '../../lib/labels'
import { formatAmount, formatFraction } from '../../lib/units'
import { Breadcrumb, InventoryList, LinkList, MethodSteps, NotesBox, RecipeHeader } from './parts'
import type { Recipe, StaffRecipe } from './queries'

const COCKTAIL_BUILDS: BuildKind[] = ['SERVICE', 'FULL', 'DRAFT']

export function CocktailDetail({ recipe, staff }: { recipe: Recipe; staff: StaffRecipe | null }) {
  const { isManager } = useMe()
  const builds = COCKTAIL_BUILDS.flatMap((kind) => recipe.builds.filter((b) => b.kind === kind).slice(0, 1))
  const [kind, setKind] = useState<BuildKind | undefined>(builds[0]?.kind)
  const [units, setUnits] = useState<'oz' | 'ml'>('oz')
  const build = builds.find((b) => b.kind === kind) ?? builds[0]
  const badge = STATUS_BADGE[recipe.status]

  const priceAndPour = [formatPrice(recipe.priceCents), recipe.volumeOz != null && `${formatFraction(recipe.volumeOz)} oz`]
    .filter(Boolean)
    .join(' · ')

  return (
    <article>
      <Breadcrumb
        items={[
          { label: 'The Book', to: '/' },
          ...(recipe.section ? [{ label: SECTION_LABEL[recipe.section], to: `/?section=${recipe.section}` }] : []),
          { label: recipe.name },
        ]}
      />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <RecipeHeader
          eyebrow={[recipe.section && SECTION_SINGULAR[recipe.section], recipe.baseSpirit].filter(Boolean).join(' · ')}
          name={recipe.name}
          description={recipe.description}
        />
        {isManager && (
          <div className="no-print flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Icon name="printer" size={18} /> Print spec card
            </Button>
            <ButtonLink to={`/recipes/${recipe.slug}/edit`} variant="secondary" size="sm">
              <Icon name="pencil" size={18} /> Edit
            </ButtonLink>
          </div>
        )}
      </div>

      {badge && (
        <p className="-mt-4 mb-6">
          <Badge tone={badge.tone}>{badge.label}</Badge>
        </p>
      )}

      {build && (
        <MetaStrip
          className="mb-10"
          items={[
            { label: 'Price · oz', value: priceAndPour || null },
            { label: 'Glass', value: build.glass },
            { label: 'Ice', value: build.ice },
            { label: 'Style', value: build.style && STYLE_LABEL[build.style] },
            { label: 'Garnish', value: build.garnish },
          ]}
        />
      )}

      <div className="grid gap-10 nav:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-10">
          {!build ? (
            <EmptyState>No spec yet. The owner is still writing this one up.</EmptyState>
          ) : (
            <>
              <section aria-labelledby="spec-heading">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <SectionHeading id="spec-heading" className="mb-0">
                    Spec
                  </SectionHeading>
                  <div className="no-print flex flex-wrap gap-2">
                    {builds.length > 1 && (
                      <Segmented
                        label="Build"
                        value={build.kind}
                        onChange={setKind}
                        options={builds.map((b) => ({ value: b.kind, label: BUILD_KIND_LABEL[b.kind] }))}
                      />
                    )}
                    <Segmented
                      label="Units"
                      value={units}
                      onChange={setUnits}
                      options={[
                        { value: 'oz', label: 'oz' },
                        { value: 'ml', label: 'ml' },
                      ]}
                    />
                  </div>
                </div>
                <p className="mb-3 text-sm text-muted">{BUILD_HINT[build.kind]}</p>
                <div>
                  {build.lines.map((line) => (
                    <SpecRow
                      key={line.id}
                      ingredient={line.ingredient}
                      note={line.note}
                      amount={formatAmount(line, units)}
                      to={line.linkedRecipe ? `/recipes/${line.linkedRecipe.slug}` : undefined}
                    />
                  ))}
                </div>
              </section>

              {build.instructions && (
                <section aria-labelledby="build-heading">
                  <SectionHeading id="build-heading">Build</SectionHeading>
                  <MethodSteps instructions={build.instructions} />
                </section>
              )}

              <NotesBox>{build.notes}</NotesBox>
            </>
          )}
        </div>

        <aside className="no-print flex flex-col gap-4">
          <PhotoPlaceholder label="Reference photo" />
          <LinkList
            title="Batches & preps used"
            items={recipe.linkedRecipes.map((r) => ({ ...r, meta: r.kind === 'PREP' ? 'Prep' : 'Batch' }))}
          />
          {staff && <InventoryList items={staff.inventoryItems} />}
        </aside>
      </div>
    </article>
  )
}
