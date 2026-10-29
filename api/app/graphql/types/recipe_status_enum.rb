module Types
  class RecipeStatusEnum < Types::BaseEnum
    values_from Recipe.statuses.values
  end
end
