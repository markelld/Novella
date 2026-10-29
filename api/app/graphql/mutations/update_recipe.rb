module Mutations
  class UpdateRecipe < RecipeMutation
    argument :id, ID
    argument :input, Types::RecipeInputType

    def resolve(id:, input:) = save(Recipe.find(id), input)
  end
end
