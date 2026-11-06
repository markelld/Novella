import { useApolloClient, useMutation } from '@apollo/client/react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { Logo } from '../components/Logo'
import { Button, Card, Checkbox, FormError, Input, Loading } from '../components/ui'
import { graphql } from '../gql'
import { hasErrorCode } from '../lib/apollo'
import { MeQuery, useMe } from '../lib/auth'
import { ChangePasswordForm } from './account/ChangePasswordForm'

const SignInMutation = graphql(`
  mutation SignIn($emailAddress: String!, $password: String!, $rememberMe: Boolean) {
    signIn(emailAddress: $emailAddress, password: $password, rememberMe: $rememberMe) {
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

/** Only same-site paths, so ?next= can't bounce people to another site. */
function safeNext(next: string | null) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/inventory'
}

export default function SignInPage() {
  const { me, loading } = useMe()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))

  if (loading) return <Loading />
  if (me && !me.mustChangePassword) return <Navigate to={next} replace />

  return (
    <div className="mx-auto flex max-w-md flex-col items-center pt-4 nav:pt-10">
      <Logo size="lg" className="mb-10" />
      <Card className="w-full p-6 nav:p-8">
        {me ? (
          <>
            <h1 className="type-display mb-2 text-[30px]">Set your password</h1>
            <p className="mb-6 text-muted">You signed in with a temporary password. Choose your own to continue.</p>
            <ChangePasswordForm submitLabel="Save and continue" />
          </>
        ) : (
          <SignInForm />
        )}
      </Card>
    </div>
  )
}

function SignInForm() {
  const client = useApolloClient()
  const [signIn, { loading }] = useMutation(SignInMutation)
  const [error, setError] = useState<string | null>(null)

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError(null)
    try {
      const { data } = await signIn({
        variables: {
          emailAddress: String(form.get('email')),
          password: String(form.get('password')),
          rememberMe: form.get('remember') === 'on',
        },
      })
      const result = data?.signIn
      if (!result?.user) {
        setError(result?.errors[0]?.message ?? 'Sign in failed. Try again.')
        return
      }
      // Fresh session: drop anything cached while signed out, then load `me`.
      // The page re-renders and redirects (or asks for a new password).
      await client.clearStore()
      await client.refetchQueries({ include: [MeQuery] })
    } catch (err) {
      setError(
        hasErrorCode(err, 'RATE_LIMITED')
          ? 'Too many tries. Take a breath and try again in a few minutes.'
          : "Couldn't reach the server. Check the connection and try again.",
      )
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <div>
        <h1 className="type-display mb-2 text-[30px]">Staff sign in</h1>
        <p className="text-muted">Inventory, counts and ordering are staff only.</p>
      </div>
      <FormError>{error}</FormError>
      <Input label="Email" name="email" type="email" autoComplete="username" inputMode="email" required autoFocus />
      <Input label="Password" name="password" type="password" autoComplete="current-password" required />
      <Checkbox name="remember" label="Keep me signed in on this device" />
      <Button type="submit" size="lg" disabled={loading}>
        {loading ? 'Signing in…' : 'Sign in'}
      </Button>
      <p className="text-center text-sm">
        <Link to="/forgot-password" className="underline">
          Forgot your password?
        </Link>
      </p>
      <p className="text-center text-sm text-muted">New here? Ask your head bartender to set up your account.</p>
    </form>
  )
}
