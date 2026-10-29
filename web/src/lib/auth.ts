import { useApolloClient, useMutation, useQuery } from '@apollo/client/react'
import { useNavigate } from 'react-router'
import { graphql } from '../gql'

export const MeQuery = graphql(`
  query Me {
    me {
      id
      name
      emailAddress
      role
      initials
      mustChangePassword
    }
  }
`)

export function useMe() {
  const { data, loading } = useQuery(MeQuery)
  const me = data?.me ?? null
  return {
    me,
    loading: loading && !data,
    isStaff: !!me,
    isManager: me?.role === 'MANAGER',
  }
}

const SignOutMutation = graphql(`
  mutation SignOut {
    signOut {
      success
    }
  }
`)

export function useSignOut() {
  const client = useApolloClient()
  const navigate = useNavigate()
  const [signOut, { loading }] = useMutation(SignOutMutation)

  const run = async () => {
    await signOut()
    // Drop every staff-only result, then learn we're signed out.
    await client.clearStore()
    await client.refetchQueries({ include: [MeQuery] })
    navigate('/')
  }
  return [run, loading] as const
}

export function signInPath(next: string) {
  return `/sign-in?next=${encodeURIComponent(next)}`
}

/** Routes that need a signed-in staff member. */
export function isStaffPath(pathname: string) {
  return /^\/(inventory|count|account)(\/|$)/.test(pathname) || /^\/recipes\/(new|[^/]+\/edit)$/.test(pathname)
}

export function roleLabel(role: string) {
  return role === 'MANAGER' ? 'Manager' : 'Bartender'
}
