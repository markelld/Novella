module Mutations
  class CreateRecipe < RecipeMutation
    argument :input, Types::RecipeInputType

    def resolve(input:) = save(Recipe.new, input)
  end
end
