module Types
  class RecipeKindEnum < Types::BaseEnum
    values_from Recipe.kinds.values
  end
end
