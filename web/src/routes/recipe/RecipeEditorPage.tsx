import { useMutation, useQuery } from '@apollo/client/react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Icon } from '../../components/Icon'
import { Button, Card, Checkbox, FormError, Input, Loading, PageTitle, SectionHeading, Select, Textarea } from '../../components/ui'
import { graphql } from '../../gql'
import type { BuildKind, BuildStyle, EditorOptionsQuery, RecipeEditorQuery, RecipeInput, RecipeKind, RecipeStatus, Section, Unit } from '../../gql/graphql'
import { BUILD_KIND_LABEL, SECTION_LABEL, SECTIONS, STYLE_LABEL } from '../../lib/labels'
import NotFound from '../NotFound'

const EditorOptionsDocument = graphql(`
  query EditorOptions {
    batches: recipes(kind: BATCH, includeRetired: true) {
      id
      name
    }
    preps: recipes(kind: PREP, includeRetired: true) {
      id
      name
    }
    inventoryItems {
      id
      name
    }
  }
`)

const RecipeEditorDocument = graphql(`
  query RecipeEditor($slug: String!) {
    recipe(slug: $slug) {
      id
      slug
      name
      kind
      section
      status
      baseSpirit
      description
      priceCents
      onMenu
      shelfLife
      builds {
        id
        kind
        label
        yieldCount
        volumeOz
        style
        glass
        ice
        garnish
        instructions
        notes
        lines {
          id
          quantity
          heavy
          unit
          ingredient
          note
          linkedRecipe {
            id
          }
          inventoryItem {
            id
          }
        }
      }
    }
  }
`)

const CreateRecipeMutation = graphql(`
  mutation CreateRecipe($input: RecipeInput!) {
    createRecipe(input: $input) {
      recipe {
        id
        slug
      }
      errors {
        field
        message
      }
    }
  }
`)

const UpdateRecipeMutation = graphql(`
  mutation UpdateRecipe($id: ID!, $input: RecipeInput!) {
    updateRecipe(id: $id, input: $input) {
      recipe {
        id
        slug
      }
      errors {
        field
        message
      }
    }
  }
`)

const RetireRecipeMutation = graphql(`
  mutation RetireRecipe($id: ID!) {
    retireRecipe(id: $id) {
      recipe {
        id
        status
      }
      errors {
        message
      }
    }
  }
`)

/* ── Draft state: strings while editing, converted on save ─ */

type LineDraft = {
  key: string
  quantity: string
  heavy: boolean
  unit: Unit | ''
  ingredient: string
  note: string
  linkedRecipeId: string
  inventoryItemId: string
}
type BuildDraft = {
  key: string
  kind: BuildKind
  label: string
  yieldCount: string
  volumeOz: string
  style: BuildStyle | ''
  glass: string
  ice: string
  garnish: string
  instructions: string
  notes: string
  lines: LineDraft[]
}
type Draft = {
  name: string
  slug: string
  kind: RecipeKind
  section: Section | ''
  status: RecipeStatus
  baseSpirit: string
  description: string
  price: string
  onMenu: boolean
  shelfLife: string
  builds: BuildDraft[]
}

const key = () => crypto.randomUUID()
const str = (value: string | number | null | undefined) => (value == null ? '' : String(value))
const emptyLine = (): LineDraft => ({ key: key(), quantity: '', heavy: false, unit: 'OZ', ingredient: '', note: '', linkedRecipeId: '', inventoryItemId: '' })
const emptyBuild = (kind: BuildKind): BuildDraft => ({
  key: key(),
  kind,
  label: '',
  yieldCount: '',
  volumeOz: '',
  style: '',
  glass: '',
  ice: '',
  garnish: '',
  instructions: '',
  notes: '',
  lines: [emptyLine()],
})

function toDraft(recipe: NonNullable<RecipeEditorQuery['recipe']> | null): Draft {
  if (!recipe) {
    return {
      name: '', slug: '', kind: 'COCKTAIL', section: 'ROTATING', status: 'IN_DEVELOPMENT', baseSpirit: '', description: '',
      price: '', onMenu: false, shelfLife: '', builds: [emptyBuild('SERVICE'), emptyBuild('FULL')],
    }
  }
  return {
    name: recipe.name,
    slug: recipe.slug,
    kind: recipe.kind,
    section: recipe.section ?? '',
    status: recipe.status,
    baseSpirit: str(recipe.baseSpirit),
    description: str(recipe.description),
    price: recipe.priceCents == null ? '' : (recipe.priceCents / 100).toFixed(2),
    onMenu: recipe.onMenu,
    shelfLife: str(recipe.shelfLife),
    builds: recipe.builds.map((b) => ({
      key: b.id,
      kind: b.kind,
      label: str(b.label),
      yieldCount: str(b.yieldCount),
      volumeOz: str(b.volumeOz),
      style: b.style ?? '',
      glass: str(b.glass),
      ice: str(b.ice),
      garnish: str(b.garnish),
      instructions: str(b.instructions),
      notes: str(b.notes),
      lines: b.lines.map((l) => ({
        key: l.id,
        quantity: str(l.quantity),
        heavy: l.heavy,
        unit: l.unit ?? '',
        ingredient: l.ingredient,
        note: str(l.note),
        linkedRecipeId: l.linkedRecipe?.id ?? '',
        inventoryItemId: l.inventoryItem?.id ?? '',
      })),
    })),
  }
}

function toInput(draft: Draft): RecipeInput {
  const text = (value: string) => value.trim() || null
  const num = (value: string) => (value.trim() === '' ? null : Number(value))
  return {
    name: draft.name.trim(),
    slug: text(draft.slug),
    kind: draft.kind,
    section: draft.kind === 'COCKTAIL' ? draft.section || null : null,
    status: draft.status,
    baseSpirit: text(draft.baseSpirit),
    description: text(draft.description),
    priceCents: draft.price.trim() === '' ? null : Math.round(Number(draft.price) * 100),
    onMenu: draft.kind === 'COCKTAIL' && draft.onMenu,
    shelfLife: text(draft.shelfLife),
    builds: draft.builds.map((b) => ({
      kind: b.kind,
      label: text(b.label),
      yieldCount: num(b.yieldCount),
      volumeOz: b.kind === 'BATCH' ? null : num(b.volumeOz),
      style: b.style || null,
      glass: text(b.glass),
      ice: text(b.ice),
      garnish: text(b.garnish),
      instructions: text(b.instructions),
      notes: text(b.notes),
      lines: b.lines
        .filter((l) => l.ingredient.trim())
        .map((l) => ({
          quantity: num(l.quantity),
          heavy: l.heavy,
          unit: l.unit || null,
          ingredient: l.ingredient.trim(),
          note: text(l.note),
          linkedRecipeId: l.linkedRecipeId || null,
          inventoryItemId: l.inventoryItemId || null,
        })),
    })),
  }
}

/* ── Page ─────────────────────────────────────────────────── */

export default function RecipeEditorPage() {
  const { slug } = useParams()
  const options = useQuery(EditorOptionsDocument)
  const existing = useQuery(RecipeEditorDocument, { variables: { slug: slug ?? '' }, skip: !slug, fetchPolicy: 'network-only' })

  if (options.loading || existing.loading) return <Loading />
  if (slug && !existing.data?.recipe) return <NotFound />
  const recipe = existing.data?.recipe ?? null
  return <RecipeForm key={recipe?.id ?? 'new'} recipe={recipe} options={options.data} />
}

const UNITS: Unit[] = ['OZ', 'ML', 'L', 'TSP', 'BS', 'DASH', 'DROPS', 'SPRAYS']
const STATUSES: { value: RecipeStatus; label: string }[] = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'IN_DEVELOPMENT', label: 'In R&D' },
  { value: 'NEEDS_SPEC', label: 'Needs spec' },
  { value: 'RETIRED', label: 'Retired' },
]

function RecipeForm({ recipe, options }: { recipe: NonNullable<RecipeEditorQuery['recipe']> | null; options: EditorOptionsQuery | undefined }) {
  const navigate = useNavigate()
  const [draft, setDraft] = useState<Draft>(() => toDraft(recipe))
  const [errors, setErrors] = useState<{ field?: string | null; message: string }[]>([])
  const [create, createState] = useMutation(CreateRecipeMutation, { refetchQueries: ['Book', 'Batches'] })
  const [update, updateState] = useMutation(UpdateRecipeMutation, { refetchQueries: ['Book', 'Batches', 'Recipe'] })
  const [retire] = useMutation(RetireRecipeMutation, { refetchQueries: ['Book', 'Batches'] })
  const saving = createState.loading || updateState.loading

  const set = <K extends keyof Draft>(field: K, value: Draft[K]) => setDraft((d) => ({ ...d, [field]: value }))
  const setBuild = (index: number, patch: Partial<BuildDraft>) =>
    setDraft((d) => ({ ...d, builds: d.builds.map((b, i) => (i === index ? { ...b, ...patch } : b)) }))
  const setLine = (buildIndex: number, lineIndex: number, patch: Partial<LineDraft>) =>
    setDraft((d) => ({
      ...d,
      builds: d.builds.map((b, i) => (i === buildIndex ? { ...b, lines: b.lines.map((l, j) => (j === lineIndex ? { ...l, ...patch } : l)) } : b)),
    }))
  const fieldError = (field: string) => errors.find((e) => e.field === field)?.message

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const input = toInput(draft)
    try {
      const result = recipe
        ? (await update({ variables: { id: recipe.id, input } })).data?.updateRecipe
        : (await create({ variables: { input } })).data?.createRecipe
      if (result?.recipe) navigate(`/recipes/${result.recipe.slug}`)
      else setErrors(result?.errors ?? [{ message: "Couldn't save." }])
    } catch {
      setErrors([{ message: "Couldn't reach the server. Your changes are still here; try again." }])
    }
  }

  const onRetire = async () => {
    if (!recipe || !window.confirm(`Retire ${recipe.name}? It disappears from the public Book.`)) return
    await retire({ variables: { id: recipe.id } })
    navigate('/')
  }

  const buildKinds: BuildKind[] = draft.kind === 'COCKTAIL' ? ['SERVICE', 'FULL', 'DRAFT'] : ['BATCH']
  const generalErrors = errors.filter((e) => !['name', 'slug'].includes(e.field ?? ''))

  return (
    <form onSubmit={onSubmit} noValidate>
      <PageTitle eyebrow={recipe ? 'Edit recipe' : 'New recipe'}>{draft.name || 'Untitled'}</PageTitle>

      <div className="flex flex-col gap-8">
        {generalErrors.length > 0 && <FormError>{generalErrors.map((e) => e.message).join(' ')}</FormError>}

        <Card className="grid gap-4 sm:grid-cols-2">
          <Input label="Name" value={draft.name} onChange={(e) => set('name', e.target.value)} required error={fieldError('name')} />
          <Input label="Slug" value={draft.slug} onChange={(e) => set('slug', e.target.value)} hint="The URL. Left blank, it's made from the name." error={fieldError('slug')} />
          <Select label="Kind" value={draft.kind} onChange={(e) => set('kind', e.target.value as RecipeKind)}>
            <option value="COCKTAIL">Cocktail</option>
            <option value="BATCH">Batch</option>
            <option value="PREP">Prep</option>
          </Select>
          <Select label="Status" value={draft.status} onChange={(e) => set('status', e.target.value as RecipeStatus)}>
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
          {draft.kind === 'COCKTAIL' && (
            <Select label="Section" value={draft.section} onChange={(e) => set('section', e.target.value as Section)}>
              {SECTIONS.map((s) => (
                <option key={s} value={s}>
                  {SECTION_LABEL[s]}
                </option>
              ))}
            </Select>
          )}
          <Input label="Base spirit" value={draft.baseSpirit} onChange={(e) => set('baseSpirit', e.target.value)} placeholder="Gin or Mezcal" />
          <div className="sm:col-span-2">
            <Textarea label="Menu description" value={draft.description} onChange={(e) => set('description', e.target.value)} rows={2} />
          </div>
          {draft.kind === 'COCKTAIL' ? (
            <>
              <Input label="Price ($)" type="number" inputMode="decimal" min={0} step={0.5} value={draft.price} onChange={(e) => set('price', e.target.value)} />
              <Checkbox className="self-end pb-3" label="On the menu now" checked={draft.onMenu} onChange={(e) => set('onMenu', e.target.checked)} />
            </>
          ) : (
            <Input label="Shelf life" value={draft.shelfLife} onChange={(e) => set('shelfLife', e.target.value)} placeholder="2 weeks" />
          )}
        </Card>

        <section aria-labelledby="builds-heading" className="flex flex-col gap-4">
          <SectionHeading id="builds-heading" className="mb-0">
            Builds
          </SectionHeading>
          {draft.builds.map((build, buildIndex) => (
            <Card key={build.key} className="flex flex-col gap-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="w-40">
                  <Select label="Build" value={build.kind} onChange={(e) => setBuild(buildIndex, { kind: e.target.value as BuildKind })}>
                    {(['SERVICE', 'FULL', 'DRAFT', 'BATCH'] as BuildKind[]).map((k) => (
                      <option key={k} value={k}>
                        {BUILD_KIND_LABEL[k]}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="min-w-40 flex-1">
                  <Input label="Label" value={build.label} onChange={(e) => setBuild(buildIndex, { label: e.target.value })} placeholder={build.kind === 'BATCH' ? 'Full batch' : 'Service'} />
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDraft((d) => ({ ...d, builds: d.builds.filter((_, i) => i !== buildIndex) }))}
                  aria-label={`Remove ${BUILD_KIND_LABEL[build.kind]} build`}
                >
                  <Icon name="x" size={18} /> Remove
                </Button>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <Select label="Style" value={build.style} onChange={(e) => setBuild(buildIndex, { style: e.target.value as BuildStyle | '' })}>
                  <option value="">—</option>
                  {(Object.keys(STYLE_LABEL) as BuildStyle[]).map((s) => (
                    <option key={s} value={s}>
                      {STYLE_LABEL[s]}
                    </option>
                  ))}
                </Select>
                {build.kind === 'BATCH' || build.kind === 'DRAFT' ? (
                  <Input label="Yield (cocktails)" type="number" inputMode="numeric" min={1} value={build.yieldCount} onChange={(e) => setBuild(buildIndex, { yieldCount: e.target.value })} />
                ) : (
                  <Input label="Glass" value={build.glass} onChange={(e) => setBuild(buildIndex, { glass: e.target.value })} />
                )}
                <Input label="Ice" value={build.ice} onChange={(e) => setBuild(buildIndex, { ice: e.target.value })} />
                <Input label="Garnish" value={build.garnish} onChange={(e) => setBuild(buildIndex, { garnish: e.target.value })} />
                {build.kind !== 'BATCH' && (
                  <Input label="Volume (oz)" type="number" inputMode="decimal" min={0} step={0.25} value={build.volumeOz} onChange={(e) => setBuild(buildIndex, { volumeOz: e.target.value })} />
                )}
              </div>

              <fieldset className="flex flex-col gap-2">
                <legend className="eyebrow mb-2">Lines</legend>
                {build.lines.map((line, lineIndex) => (
                  <LineRow
                    key={line.key}
                    line={line}
                    options={options}
                    onChange={(patch) => setLine(buildIndex, lineIndex, patch)}
                    onRemove={() => setBuild(buildIndex, { lines: build.lines.filter((_, j) => j !== lineIndex) })}
                  />
                ))}
                <Button variant="secondary" size="sm" className="self-start" onClick={() => setBuild(buildIndex, { lines: [...build.lines, emptyLine()] })}>
                  <Icon name="plus" size={18} /> Add line
                </Button>
              </fieldset>

              <Textarea label="Method" value={build.instructions} onChange={(e) => setBuild(buildIndex, { instructions: e.target.value })} hint="Write it as sentences; each becomes a numbered step." />
              <Textarea label="Notes" value={build.notes} onChange={(e) => setBuild(buildIndex, { notes: e.target.value })} rows={2} />
            </Card>
          ))}
          <div className="flex flex-wrap gap-2">
            {buildKinds.map((kind) => (
              <Button key={kind} variant="secondary" size="sm" onClick={() => setDraft((d) => ({ ...d, builds: [...d.builds, emptyBuild(kind)] }))}>
                <Icon name="plus" size={18} /> {BUILD_KIND_LABEL[kind]} build
              </Button>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap gap-2 border-t border-line pt-6">
          <Button type="submit" size="lg" disabled={saving}>
            {saving ? 'Saving…' : recipe ? 'Save recipe' : 'Create recipe'}
          </Button>
          <Button variant="secondary" size="lg" onClick={() => navigate(-1)}>
            Cancel
          </Button>
          {recipe && recipe.status !== 'RETIRED' && (
            <Button variant="ghost" size="lg" className="ml-auto" onClick={onRetire}>
              Retire
            </Button>
          )}
        </div>
      </div>
    </form>
  )
}

function LineRow({
  line,
  options,
  onChange,
  onRemove,
}: {
  line: LineDraft
  options: EditorOptionsQuery | undefined
  onChange: (patch: Partial<LineDraft>) => void
  onRemove: () => void
}) {
  const small = 'h-11 w-full min-w-0 rounded-[10px] border border-line bg-bg px-3 text-ink'
  const cell = (label: string, control: ReactNode, className = '') => (
    <label className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <span className="text-xs font-bold text-muted">{label}</span>
      {control}
    </label>
  )
  // Phones: ingredient on its own row, then two columns. Desktop: one row per line.
  return (
    <div className="relative grid grid-cols-2 items-end gap-2 rounded-[10px] border border-line p-3 pr-14 nav:grid-cols-[5rem_6rem_minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1.3fr)] nav:pr-14">
      {cell('Ingredient', <input value={line.ingredient} onChange={(e) => onChange({ ingredient: e.target.value })} className={small} />, 'col-span-2 nav:order-3 nav:col-span-1')}
      {cell('Qty', <input type="number" inputMode="decimal" min={0} step="any" value={line.quantity} onChange={(e) => onChange({ quantity: e.target.value })} className={small} />, 'nav:order-1')}
      {cell(
        'Unit',
        <select value={line.unit} onChange={(e) => onChange({ unit: e.target.value as Unit | '' })} className={small}>
          <option value="">—</option>
          {UNITS.map((u) => (
            <option key={u} value={u}>
              {u === 'BS' || u === 'L' ? u : u.toLowerCase()}
            </option>
          ))}
        </select>,
        'nav:order-2',
      )}
      {cell('Note', <input value={line.note} onChange={(e) => onChange({ note: e.target.value })} className={small} />, 'col-span-2 nav:order-4 nav:col-span-1')}
      {cell(
        'Pours from batch',
        <select value={line.linkedRecipeId} onChange={(e) => onChange({ linkedRecipeId: e.target.value })} className={small}>
          <option value="">—</option>
          {[...(options?.batches ?? []), ...(options?.preps ?? [])].map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>,
        'nav:order-5',
      )}
      {cell(
        'Inventory item',
        <select value={line.inventoryItemId} onChange={(e) => onChange({ inventoryItemId: e.target.value })} className={small}>
          <option value="">—</option>
          {(options?.inventoryItems ?? []).map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>,
        'nav:order-6',
      )}
      <div className="col-span-2 nav:order-7 nav:col-span-6">
        <Checkbox label="Heavy pour (shows as 1+ oz)" checked={line.heavy} onChange={(e) => onChange({ heavy: e.target.checked })} />
      </div>
      <button type="button" onClick={onRemove} className="absolute top-2 right-2 grid size-11 place-items-center rounded-full text-muted hover:bg-surface-2" aria-label="Remove line">
        <Icon name="x" size={18} />
      </button>
    </div>
  )
}
