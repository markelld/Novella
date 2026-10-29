import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Card, Chip, ChipRow, Eyebrow, SectionHeading, Segmented, SpecRow } from '../../components/ui'
import { STYLE_LABEL } from '../../lib/labels'
import { MULTIPLIERS, formatVolume, perDrinkOz, presetCounts, scaleFactor, totalVolumeMl, type ScaleTarget } from '../../lib/scale'
import { formatAmount, formatFraction, type UnitMode } from '../../lib/units'
import { Breadcrumb, LinkList, MethodSteps, NotesBox, RecipeHeader } from './parts'
import type { Build, Recipe, StaffRecipe } from './queries'
import { StaffBatchTools } from './StaffBatchTools'

export function BatchDetail({ recipe, staff }: { recipe: Recipe; staff: StaffRecipe | null }) {
  const [buildId, setBuildId] = useState(recipe.defaultBuild?.id)
  const build = recipe.builds.find((b) => b.id === buildId) ?? recipe.builds[0]
  const kindLabel = recipe.kind === 'PREP' ? 'Prep' : 'Batch'

  return (
    <article>
      <Breadcrumb items={[{ label: 'Batches & preps', to: '/batches' }, { label: recipe.name }]} />
      <RecipeHeader
        eyebrow={[build?.label ?? kindLabel, build?.style && STYLE_LABEL[build.style]].filter(Boolean).join(' · ')}
        name={recipe.name}
        description={recipe.description}
      />

      {recipe.builds.length > 1 && (
        <ChipRow className="mb-6" role="group" aria-label="Batch size">
          {recipe.builds.map((b) => (
            <Chip key={b.id} active={b.id === build?.id} onClick={() => setBuildId(b.id)}>
              {b.label ?? 'Batch'}
            </Chip>
          ))}
        </ChipRow>
      )}

      <div className="grid gap-10 nav:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-10">
          {build ? (
            // Remount per size so the scaler resets to that size's yield.
            <Scaler key={build.id} build={build} />
          ) : (
            <p className="text-muted">No build written up yet.</p>
          )}

          {recipe.linkedRecipes
            .filter((sub) => sub.builds.length > 0)
            .map((sub) => (
              <SubRecipeCard key={sub.id} recipe={sub} />
            ))}

          {build?.instructions && (
            <section aria-labelledby="method-heading">
              <SectionHeading id="method-heading">Method</SectionHeading>
              <MethodSteps instructions={build.instructions} />
            </section>
          )}

          <NotesBox>{build?.notes}</NotesBox>
        </div>

        <aside className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Tile label="Per drink">{build && perDrinkLabel(build)}</Tile>
            <Tile label="Base spirit">{recipe.baseSpirit}</Tile>
            <Tile label="Shelf life">{recipe.shelfLife}</Tile>
            {staff && (
              <Tile label="Par">
                {staff.inventoryItem && `${formatFraction(staff.inventoryItem.par)} ${staff.inventoryItem.unit === 'L' ? 'L' : staff.inventoryItem.unit.toLowerCase()}`}
              </Tile>
            )}
          </div>
          <LinkList title="Used in" items={recipe.usedIn} />
          {staff && build && <StaffBatchTools recipe={recipe} build={build} staff={staff} />}
        </aside>
      </div>
    </article>
  )
}

function perDrinkLabel(build: Build) {
  const oz = perDrinkOz(build.lines, build.yieldCount)
  return oz == null ? null : `${formatFraction(Math.round(oz * 4) / 4)} oz`
}

function Tile({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <div className="rounded-[14px] border border-line bg-surface px-4 py-3">
      <Eyebrow className="mb-1">{label}</Eyebrow>
      <p className="text-[18px] leading-tight font-bold">{children || '—'}</p>
    </div>
  )
}

/* ── Scaler ──────────────────────────────────────────────── */

const UNIT_OPTIONS = [
  { value: 'asWritten', label: 'As written' },
  { value: 'oz', label: 'oz' },
  { value: 'ml', label: 'ml' },
] as const

function Scaler({ build }: { build: Build }) {
  const yieldCount = build.yieldCount ?? null
  const [target, setTarget] = useState<ScaleTarget>(yieldCount ? { cocktails: yieldCount } : { multiplier: 1 })
  const [mode, setMode] = useState<UnitMode>('asWritten')
  const factor = scaleFactor(yieldCount, target)
  const total = totalVolumeMl(build.lines, factor)

  return (
    <Card aria-labelledby="scaler-heading" role="region">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SectionHeading id="scaler-heading" className="mb-0">
          Scale it
        </SectionHeading>
        <Segmented label="Units" value={mode} onChange={setMode} options={UNIT_OPTIONS} />
      </div>

      {yieldCount && 'cocktails' in target ? (
        <div className="mb-5 flex flex-wrap items-end gap-2">
          {presetCounts(yieldCount).map((count) => (
            <Chip key={count} active={target.cocktails === count} onClick={() => setTarget({ cocktails: count })}>
              {count === yieldCount ? `${count} (written)` : count}
            </Chip>
          ))}
          <label className="flex items-center gap-2">
            <span className="sr-only">Cocktails</span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              value={target.cocktails || ''}
              onChange={(event) => setTarget({ cocktails: Math.max(0, Number(event.target.value)) })}
              className="h-11 w-24 rounded-[10px] border border-line bg-bg px-3 text-center font-bold"
            />
            <span className="text-sm text-muted">cocktails</span>
          </label>
        </div>
      ) : (
        'multiplier' in target && (
          <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Multiplier">
            {MULTIPLIERS.map((m) => (
              <Chip key={m} active={target.multiplier === m} onClick={() => setTarget({ multiplier: m })}>
                {m === 0.5 ? '½' : m}×
              </Chip>
            ))}
          </div>
        )
      )}

      <div>
        {build.lines.map((line) => (
          <SpecRow
            key={line.id}
            ingredient={line.ingredient}
            note={line.note}
            amount={formatAmount(line, mode, factor)}
            to={line.linkedRecipe ? `/recipes/${line.linkedRecipe.slug}` : undefined}
          />
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 border-t border-line pt-4">
        <span className="eyebrow">Total yield</span>
        <span className="text-right">
          {total > 0 && <span className="type-display text-[26px]">{formatVolume(total, mode)}</span>}
          {yieldCount && 'cocktails' in target && (
            <span className="block text-sm text-muted">
              {target.cocktails} {target.cocktails === 1 ? 'cocktail' : 'cocktails'}
            </span>
          )}
        </span>
      </div>
    </Card>
  )
}

function SubRecipeCard({ recipe }: { recipe: Recipe['linkedRecipes'][number] }) {
  const build = recipe.builds[0]
  return (
    <Card>
      <div className="mb-2 flex items-start justify-between gap-3">
        <div>
          <Eyebrow className="mb-1">Sub-recipe{recipe.shelfLife && ` · keeps ${recipe.shelfLife}`}</Eyebrow>
          <h3 className="type-display text-[26px]">{recipe.name}</h3>
        </div>
        <Link to={`/recipes/${recipe.slug}`} className="shrink-0 py-2 text-sm font-bold underline underline-offset-4">
          Open
        </Link>
      </div>
      {build.lines.map((line) => (
        <SpecRow key={line.id} ingredient={line.ingredient} note={line.note} amount={formatAmount(line)} />
      ))}
      {build.instructions && (
        <div className="mt-4">
          <MethodSteps instructions={build.instructions} />
        </div>
      )}
    </Card>
  )
}
