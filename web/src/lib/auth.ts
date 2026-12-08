import { useApolloClient, useMutation, useQuery } from '@apollo/client/react'
import { useNavigate } from 'react-router'
import { graphql } from '../gql'
import type { Role } from '../gql/graphql'

export const MeQuery = graphql(`
  query Me {
    me {
      id
      name
      emailAddress
      role
      initials
      mustChangePassword
      assignableRoles
      addsPhotos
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
    /** Head bartender and up: edit recipes and inventory, manage staff below them. */
    isManager: !!me && me.role !== 'BARTENDER',
    /** Adds, replaces and removes recipe reference photos (everyone but beverage directors). */
    addsPhotos: !!me?.addsPhotos,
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
  // Nothing to come back to, and a reset link's token shouldn't travel in another URL.
  if (/^\/(forgot|reset)-password/.test(next)) return '/sign-in'
  return `/sign-in?next=${encodeURIComponent(next)}`
}

/** Routes that need a signed-in staff member. */
export function isStaffPath(pathname: string) {
  return /^\/(inventory|count|account)(\/|$)/.test(pathname) || /^\/recipes\/(new|[^/]+\/edit)$/.test(pathname)
}

const ROLE_LABEL: Record<Role, string> = {
  BARTENDER: 'Bartender',
  HEAD_BARTENDER: 'Head bartender',
  BEVERAGE_DIRECTOR: 'Beverage director',
  OWNER: 'Owner',
  ADMIN: 'Admin',
}

export function roleLabel(role: Role) {
  return ROLE_LABEL[role]
}
