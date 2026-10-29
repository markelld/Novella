module Mutations
  class RetireRecipe < RecipeMutation
    argument :id, ID

    def resolve(id:)
      recipe = Recipe.find(id)
      recipe.update!(status: "retired", updated_by: current_user)
      { recipe: recipe, errors: [] }
    end
  end
end
