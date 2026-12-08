import { useMutation } from '@apollo/client/react'
import { useRef, useState, type ChangeEvent } from 'react'
import { Button, FormError, PhotoPlaceholder } from '../../components/ui'
import { graphql } from '../../gql'
import { shrinkPhoto } from '../../lib/photo'

const SetRecipePhotoMutation = graphql(`
  mutation SetRecipePhoto($id: ID!, $photo: String) {
    setRecipePhoto(id: $id, photo: $photo) {
      recipe {
        id
        photoUrl
      }
      errors {
        field
        message
      }
    }
  }
`)

/** The reference photo: how the drink should look going out. See User::PHOTO_ROLES for who can change it. */
export function RecipePhoto({
  recipe,
  canEdit,
}: {
  recipe: { id: string; name: string; photoUrl?: string | null }
  canEdit: boolean
}) {
  const [setPhoto, { loading }] = useMutation(SetRecipePhotoMutation)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState<string>()
  const input = useRef<HTMLInputElement>(null)
  const busy = working || loading

  const save = async (photo: string | null) => {
    try {
      const { data } = await setPhoto({ variables: { id: recipe.id, photo } })
      setError(data?.setRecipePhoto?.errors[0]?.message)
    } catch {
      setError("Couldn't save. Check the connection and try again.")
    }
  }

  const onPick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = '' // so picking the same file again still fires
    if (!file) return
    setWorking(true)
    setError(undefined)
    try {
      const photo = await shrinkPhoto(file).catch(() => null)
      if (photo) await save(photo)
      else setError("That file couldn't be opened as a photo. Try a JPEG or PNG.")
    } finally {
      setWorking(false)
    }
  }

  const onRemove = () => {
    if (window.confirm(`Remove the reference photo for ${recipe.name}?`)) void save(null)
  }

  return (
    <div className="flex flex-col gap-2">
      {recipe.photoUrl ? (
        <a href={recipe.photoUrl} target="_blank" rel="noreferrer" title="Open full size">
          <img
            src={recipe.photoUrl}
            alt={`Reference photo: ${recipe.name}`}
            className="aspect-[4/5] w-full rounded-[14px] bg-surface-2 object-cover"
          />
        </a>
      ) : (
        <PhotoPlaceholder label={busy ? 'Uploading…' : 'Reference photo'} />
      )}
      {canEdit && (
        <>
          <input ref={input} type="file" accept="image/*" className="hidden" onChange={onPick} aria-label="Choose a reference photo" />
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" className="flex-1" disabled={busy} onClick={() => input.current?.click()}>
              {busy ? 'Saving…' : recipe.photoUrl ? 'Replace photo' : 'Add photo'}
            </Button>
            {recipe.photoUrl && (
              <Button variant="ghost" size="sm" disabled={busy} onClick={onRemove}>
                Remove
              </Button>
            )}
          </div>
          <FormError>{error}</FormError>
        </>
      )}
    </div>
  )
}
