import { useMutation } from '@apollo/client/react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Logo } from '../components/Logo'
import { Button, Card, FormError, Input } from '../components/ui'
import { graphql } from '../gql'

const RequestPasswordResetMutation = graphql(`
  mutation RequestPasswordReset($emailAddress: String!) {
    requestPasswordReset(emailAddress: $emailAddress) {
      success
    }
  }
`)

export default function ForgotPasswordPage() {
  const [requestReset, { loading }] = useMutation(RequestPasswordResetMutation)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError(null)
    try {
      await requestReset({ variables: { emailAddress: String(form.get('email')) } })
      setSent(true)
    } catch {
      setError("Couldn't reach the server. Check the connection and try again.")
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col items-center pt-4 nav:pt-10">
      <Logo size="lg" className="mb-10" />
      <Card className="w-full p-6 nav:p-8">
        <h1 className="type-display mb-2 text-[30px]">Reset your password</h1>
        {sent ? (
          <p role="status" className="text-muted">
            If that email belongs to a staff account, a reset link is on its way. It works for 30 minutes.
          </p>
        ) : (
          <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
            <p className="text-muted">Enter your work email and we'll send you a link to choose a new one.</p>
            <FormError>{error}</FormError>
            <Input label="Email" name="email" type="email" autoComplete="username" inputMode="email" required autoFocus />
            <Button type="submit" size="lg" disabled={loading}>
              {loading ? 'Sending…' : 'Send reset link'}
            </Button>
          </form>
        )}
        <p className="mt-5 text-center text-sm text-muted">
          <Link to="/sign-in" className="underline">
            Back to sign in
          </Link>
        </p>
      </Card>
    </div>
  )
}
