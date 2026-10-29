import type { Recipe, StaffRecipe } from './queries'
import { RecipeHeader } from './parts'

export function BatchDetail({ recipe }: { recipe: Recipe; staff: StaffRecipe | null }) {
  return <RecipeHeader eyebrow="Batch" name={recipe.name} description={recipe.description} />
}
