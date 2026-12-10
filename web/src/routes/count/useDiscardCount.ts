import { useMutation } from '@apollo/client/react'
import { graphql } from '../../gql'
import { useMe } from '../../lib/auth'

const DiscardCountMutation = graphql(`
  mutation DiscardCount($countId: ID!) {
    discardCount(countId: $countId) {
      countId
      errors {
        message
      }
    }
  }
`)

type Discardable = { id: string; label: string; counted: number; user: { id: string; name: string } }

/**
 * Deleting an open count, shared by the start screen and the count itself.
 * Whoever started the count, or a head bartender and up, can do it.
 */
export function useDiscardCount() {
  const { me, isManager } = useMe()
  const [discard, { loading }] = useMutation(DiscardCountMutation, { refetchQueries: ['CountStart', 'Inventory'] })

  const canDiscard = (count: Pick<Discardable, 'user'>) => !!me && (me.id === count.user.id || isManager)

  /** Asks first. Resolves to null when cancelled, otherwise an error message or '' on success. */
  const discardCount = async (count: Discardable): Promise<string | null> => {
    const lost = count.counted ? ` The ${count.counted} ${count.counted === 1 ? 'number' : 'numbers'} entered so far will be lost.` : ''
    if (!window.confirm(`Delete this ${count.label.toLowerCase()} started by ${count.user.name}?${lost} Stock isn't changed.`)) return null
    try {
      const result = (await discard({ variables: { countId: count.id } })).data?.discardCount
      return result?.countId ? '' : (result?.errors[0]?.message ?? "Couldn't delete the count.")
    } catch {
      return "Couldn't reach the server. Check the connection and try again."
    }
  }

  return { canDiscard, discardCount, discarding: loading }
}
