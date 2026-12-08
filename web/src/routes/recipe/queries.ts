import { graphql } from '../../gql'
import type { RecipeQuery, RecipeStaffQuery } from '../../gql/graphql'

// Public fields only. Staff-only fields live in RecipeStaffDocument, which
// runs only for signed-in staff, so a public visitor never gets UNAUTHENTICATED.
export const RecipeDocument = graphql(`
  query Recipe($slug: String!) {
    recipe(slug: $slug) {
      id
      slug
      name
      kind
      section
      status
      baseSpirit
      description
      priceCents
      onMenu
      shelfLife
      photoUrl
      defaultBuild {
        id
      }
      builds {
        id
        kind
        label
        yieldCount
        volumeOz
        style
        glass
        ice
        garnish
        instructions
        notes
        lines {
          id
          quantity
          heavy
          unit
          ingredient
          note
          linkedRecipe {
            id
            slug
            name
            kind
          }
        }
      }
      usedIn {
        id
        slug
        name
      }
      linkedRecipes {
        id
        slug
        name
        kind
        shelfLife
        builds {
          id
          label
          yieldCount
          instructions
          lines {
            id
            quantity
            heavy
            unit
            ingredient
            note
          }
        }
      }
    }
  }
`)

export const RecipeStaffDocument = graphql(`
  query RecipeStaff($slug: String!) {
    recipe(slug: $slug) {
      id
      updatedAt
      updatedBy {
        id
        name
      }
      inventoryItems {
        id
        name
        location
      }
      inventoryItem {
        id
        par
        onHand
        unit
      }
      batchLogs(limit: 8) {
        id
        label
        cocktails
        multiplier
        note
        createdAt
        user {
          id
          name
          initials
        }
      }
    }
  }
`)

export type Recipe = NonNullable<RecipeQuery['recipe']>
export type Build = Recipe['builds'][number]
export type Line = Build['lines'][number]
export type StaffRecipe = NonNullable<RecipeStaffQuery['recipe']>
