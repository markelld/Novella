import { useApolloClient, useMutation } from '@apollo/client/react'
import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { Logo } from '../components/Logo'
import { Button, ButtonLink, Card, FormError, Input } from '../components/ui'
import { graphql } from '../gql'
import { MeQuery } from '../lib/auth'

const ResetPasswordMutation = graphql(`
  mutation ResetPassword($token: String!, $newPassword: String!) {
    resetPassword(token: $token, newPassword: $newPassword) {
      success
      errors {
        field
        message
      }
    }
  }
`)

type FieldErrors = Partial<Record<'newPassword' | 'confirm' | 'form', string>>

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const [done, setDone] = useState(false)
  const [expired, setExpired] = useState(!token)

  return (
    <div className="mx-auto flex max-w-md flex-col items-center pt-4 nav:pt-10">
      <Logo size="lg" className="mb-10" />
      <Card className="w-full p-6 nav:p-8">
        {done ? (
          <>
            <h1 className="type-display mb-2 text-[30px]">Password updated</h1>
            <p className="mb-6 text-muted">You've been signed out everywhere. Sign in with your new password.</p>
            <ButtonLink to="/sign-in">Sign in</ButtonLink>
          </>
        ) : expired || !token ? (
          <>
            <h1 className="type-display mb-2 text-[30px]">This link has expired</h1>
            <p className="mb-6 text-muted">Reset links work once, for 30 minutes. Request a new one to continue.</p>
            <ButtonLink to="/forgot-password">Send a new link</ButtonLink>
          </>
        ) : (
          <ResetForm token={token} onDone={() => setDone(true)} onExpired={() => setExpired(true)} />
        )}
      </Card>
    </div>
  )
}

function ResetForm({ token, onDone, onExpired }: { token: string; onDone: () => void; onExpired: () => void }) {
  const client = useApolloClient()
  const [resetPassword, { loading }] = useMutation(ResetPasswordMutation)
  const [errors, setErrors] = useState<FieldErrors>({})

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const newPassword = String(form.get('newPassword'))
    if (newPassword !== form.get('confirm')) {
      setErrors({ confirm: "The passwords don't match." })
      return
    }
    try {
      const result = (await resetPassword({ variables: { token, newPassword } })).data?.resetPassword
      if (result?.success) {
        // Every session just ended, including one in this browser.
        await client.clearStore()
        await client.refetchQueries({ include: [MeQuery] })
        onDone()
      } else if (result?.errors.some((e) => e.field === 'token')) {
        onExpired()
      } else {
        setErrors(Object.fromEntries((result?.errors ?? []).map((e) => [e.field ?? 'form', e.message])) as FieldErrors)
      }
    } catch {
      setErrors({ form: "Couldn't save. Check the connection and try again." })
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <h1 className="type-display text-[30px]">Choose a new password</h1>
      <FormError>{errors.form}</FormError>
      <Input
        label="New password"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        minLength={8}
        required
        autoFocus
        hint="At least 8 characters."
        error={errors.newPassword}
      />
      <Input label="Confirm new password" name="confirm" type="password" autoComplete="new-password" required error={errors.confirm} />
      <Button type="submit" size="lg" disabled={loading}>
        {loading ? 'Saving…' : 'Save new password'}
      </Button>
    </form>
  )
}
