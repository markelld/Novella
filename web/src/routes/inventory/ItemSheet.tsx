import { useMutation, useQuery } from '@apollo/client/react'
import { useState, type FormEvent } from 'react'
import { Button, FormError, Input, Select, Sheet } from '../../components/ui'
import { graphql } from '../../gql'
import type { InventoryCategory, InventoryItemFieldsFragment, InventoryUnit } from '../../gql/graphql'
import { CATEGORIES, CATEGORY_LABEL, UNIT_LABEL, UNITS } from './shared'

const LinkableRecipesDocument = graphql(`
  query LinkableRecipes {
    batches: recipes(kind: BATCH) {
      id
      name
    }
    preps: recipes(kind: PREP) {
      id
      name
    }
  }
`)

const CreateItemMutation = graphql(`
  mutation CreateInventoryItem($input: InventoryItemInput!) {
    createInventoryItem(input: $input) {
      inventoryItem {
        ...InventoryItemFields
      }
      errors {
        field
        message
      }
    }
  }
`)

const UpdateItemMutation = graphql(`
  mutation UpdateInventoryItem($id: ID!, $input: InventoryItemInput!) {
    updateInventoryItem(id: $id, input: $input) {
      inventoryItem {
        ...InventoryItemFields
      }
      errors {
        field
        message
      }
    }
  }
`)

const ArchiveItemMutation = graphql(`
  mutation ArchiveInventoryItem($id: ID!) {
    archiveInventoryItem(id: $id) {
      inventoryItem {
        id
        archived
      }
      errors {
        message
      }
    }
  }
`)

type Item = InventoryItemFieldsFragment
type Errors = Record<string, string>

/** item: undefined = closed, null = new, otherwise editing that item. */
export function ItemSheet({ item, onClose }: { item: Item | null | undefined; onClose: () => void }) {
  return (
    <Sheet open={item !== undefined} onClose={onClose} title={item ? 'Edit item' : 'Add item'}>
      {/* Remount per item so the form starts from that item's values. */}
      {item !== undefined && <ItemForm key={item?.id ?? 'new'} item={item} onDone={onClose} />}
    </Sheet>
  )
}

function ItemForm({ item, onDone }: { item: Item | null; onDone: () => void }) {
  const { data: recipes } = useQuery(LinkableRecipesDocument)
  const refetch = { refetchQueries: ['Inventory'] }
  const [create, createState] = useMutation(CreateItemMutation, refetch)
  const [update, updateState] = useMutation(UpdateItemMutation, refetch)
  const [archive, archiveState] = useMutation(ArchiveItemMutation, refetch)
  const [errors, setErrors] = useState<Errors>({})
  const saving = createState.loading || updateState.loading || archiveState.loading

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const text = (name: string) => String(form.get(name) ?? '').trim() || null
    const input = {
      name: text('name') ?? '',
      category: form.get('category') as InventoryCategory,
      unit: form.get('unit') as InventoryUnit,
      par: Number(form.get('par') || 0),
      location: text('location'),
      vendor: text('vendor'),
      recipeId: text('recipeId'),
    }
    try {
      const result = item
        ? (await update({ variables: { id: item.id, input } })).data?.updateInventoryItem
        : (await create({ variables: { input } })).data?.createInventoryItem
      if (result?.inventoryItem) onDone()
      else setErrors(Object.fromEntries((result?.errors ?? []).map((e) => [e.field ?? 'form', e.message])))
    } catch {
      setErrors({ form: "Couldn't save. Check the connection and try again." })
    }
  }

  const onArchive = async () => {
    if (!item || !window.confirm(`Archive ${item.name}? It disappears from inventory and counts.`)) return
    await archive({ variables: { id: item.id } })
    onDone()
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <FormError>{errors.form}</FormError>
      <Input label="Name" name="name" defaultValue={item?.name} required error={errors.name} />
      <div className="grid grid-cols-2 gap-3">
        <Select label="Category" name="category" defaultValue={item?.category ?? 'SPIRITS'} error={errors.category}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABEL[c]}
            </option>
          ))}
        </Select>
        <Select label="Unit" name="unit" defaultValue={item?.unit ?? 'BTL'} error={errors.unit}>
          {UNITS.map((u) => (
            <option key={u} value={u}>
              {UNIT_LABEL[u]}
            </option>
          ))}
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Par" name="par" type="number" inputMode="decimal" min={0} step={0.25} defaultValue={item?.par ?? 0} error={errors.par} />
        <Input label="Location" name="location" defaultValue={item?.location ?? ''} placeholder="Back bar" error={errors.location} />
      </div>
      <Input label="Vendor" name="vendor" defaultValue={item?.vendor ?? ''} error={errors.vendor} />
      <Select label="Linked recipe" name="recipeId" defaultValue={item?.recipe?.id ?? ''} hint="For house batches and preps." error={errors.recipe}>
        <option value="">None</option>
        {recipes && (
          <>
            <optgroup label="Batches">
              {recipes.batches.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Preps">
              {recipes.preps.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </optgroup>
          </>
        )}
      </Select>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button type="submit" disabled={saving} className="flex-1">
          {item ? 'Save' : 'Add item'}
        </Button>
        {item && (
          <Button variant="secondary" onClick={onArchive} disabled={saving}>
            Archive
          </Button>
        )}
      </div>
    </form>
  )
}
