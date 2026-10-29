import { ApolloClient, ApolloLink, HttpLink, InMemoryCache } from '@apollo/client'
import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { ErrorLink } from '@apollo/client/link/error'
import { RetryLink } from '@apollo/client/link/retry'

export type ErrorCode = 'UNAUTHENTICATED' | 'FORBIDDEN' | 'RATE_LIMITED' | 'NOT_FOUND'

export function errorCodes(error: unknown): ErrorCode[] {
  if (!CombinedGraphQLErrors.is(error)) return []
  return error.errors.map((e) => e.extensions?.code).filter((code): code is ErrorCode => typeof code === 'string')
}

export function hasErrorCode(error: unknown, code: ErrorCode) {
  return errorCodes(error).includes(code)
}

// The router subscribes to this so the error link can send people to Sign in
// without knowing about React.
type UnauthenticatedHandler = () => void
const unauthenticatedHandlers = new Set<UnauthenticatedHandler>()
export function onUnauthenticated(handler: UnauthenticatedHandler) {
  unauthenticatedHandlers.add(handler)
  return () => {
    unauthenticatedHandlers.delete(handler)
  }
}

const errorLink = new ErrorLink(({ error }) => {
  // FORBIDDEN and RATE_LIMITED are shown inline by the screen that hit them.
  if (hasErrorCode(error, 'UNAUTHENTICATED')) unauthenticatedHandlers.forEach((handler) => handler())
})

// Retries network failures (a dropped connection behind the bar), never
// GraphQL errors. Count saves rely on this.
const retryLink = new RetryLink({
  delay: { initial: 500, max: 10_000, jitter: true },
  attempts: { max: 8, retryIf: (error) => !!error && !CombinedGraphQLErrors.is(error) },
})

const httpLink = new HttpLink({ uri: '/graphql', credentials: 'include' })

export const client = new ApolloClient({
  link: ApolloLink.from([errorLink, retryLink, httpLink]),
  cache: new InMemoryCache({
    // Every type is normalized by `id`, never slug: slugs change when a recipe
    // is renamed. Payload types and UserError have no id and stay embedded.
    typePolicies: Object.fromEntries(
      ['User', 'Recipe', 'Build', 'BuildLine', 'InventoryItem', 'Count', 'CountEntry', 'BatchLog'].map((type) => [
        type,
        { keyFields: ['id'] },
      ]),
    ),
  }),
})
