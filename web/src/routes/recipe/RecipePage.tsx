import { useQuery } from '@apollo/client/react'
import { useParams } from 'react-router'
import { Loading } from '../../components/ui'
import { useMe } from '../../lib/auth'
import NotFound from '../NotFound'
import { BatchDetail } from './BatchDetail'
import { CocktailDetail } from './CocktailDetail'
import { RecipeDocument, RecipeStaffDocument } from './queries'

export default function RecipePage() {
  const { slug = '' } = useParams()
  const { isStaff } = useMe()
  const { data, loading } = useQuery(RecipeDocument, { variables: { slug } })
  const staff = useQuery(RecipeStaffDocument, { variables: { slug }, skip: !isStaff })

  if (loading && !data) return <Loading />
  const recipe = data?.recipe
  if (!recipe) return <NotFound />

  const staffRecipe = isStaff ? (staff.data?.recipe ?? null) : null
  return recipe.kind === 'COCKTAIL' ? (
    // Keyed so moving to another recipe starts over on its default build.
    <CocktailDetail key={recipe.id} recipe={recipe} staff={staffRecipe} />
  ) : (
    <BatchDetail key={recipe.id} recipe={recipe} staff={staffRecipe} />
  )
}
