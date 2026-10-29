import { useMutation } from '@apollo/client/react'
import { useState, type FormEvent } from 'react'
import { Button, FormError, Input } from '../../components/ui'
import { graphql } from '../../gql'

const ChangePasswordMutation = graphql(`
  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {
    changePassword(currentPassword: $currentPassword, newPassword: $newPassword) {
      user {
        id
        mustChangePassword
      }
      errors {
        field
        message
      }
    }
  }
`)

type FieldErrors = Partial<Record<'currentPassword' | 'newPassword' | 'confirm' | 'form', string>>

export function ChangePasswordForm({ submitLabel = 'Change password', onDone }: { submitLabel?: string; onDone?: () => void }) {
  const [changePassword, { loading }] = useMutation(ChangePasswordMutation)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [saved, setSaved] = useState(false)

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const newPassword = String(form.get('newPassword'))
    setSaved(false)
    if (newPassword !== form.get('confirm')) {
      setErrors({ confirm: "The passwords don't match." })
      return
    }
    try {
      const { data } = await changePassword({
        variables: { currentPassword: String(form.get('currentPassword')), newPassword },
      })
      const result = data?.changePassword
      if (!result?.user) {
        setErrors(
          Object.fromEntries((result?.errors ?? []).map((e) => [e.field ?? 'form', e.message])) as FieldErrors,
        )
        return
      }
      // The cache now has mustChangePassword: false, which lets guarded routes through.
      setErrors({})
      setSaved(true)
      formElement.reset()
      onDone?.()
    } catch {
      setErrors({ form: "Couldn't save. Check the connection and try again." })
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <FormError>{errors.form}</FormError>
      <Input label="Current password" name="currentPassword" type="password" autoComplete="current-password" required error={errors.currentPassword} />
      <Input
        label="New password"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        minLength={8}
        required
        hint="At least 8 characters."
        error={errors.newPassword}
      />
      <Input label="Confirm new password" name="confirm" type="password" autoComplete="new-password" required error={errors.confirm} />
      <Button type="submit" disabled={loading}>
        {loading ? 'Saving…' : submitLabel}
      </Button>
      {saved && (
        <p role="status" className="text-sm font-medium">
          Password changed. Other devices have been signed out.
        </p>
      )}
    </form>
  )
}
