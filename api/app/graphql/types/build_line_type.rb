module Types
  class BuildLineType < Types::BaseObject
    field :id, ID, null: false
    field :quantity, Float, description: "Null for lines like \"top with soda\"."
    field :heavy, Boolean, null: false, description: "A heavy pour, shown as \"1+ oz\"."
    field :unit, Types::UnitEnum
    field :ingredient, String, null: false
    field :note, String
    field :linked_recipe, Types::RecipeType, description: "The batch or prep this line pours from."

    # Bar specs go down to eighths of an ounce, so keep three places here.
    def quantity = object.quantity&.to_f&.round(3)

    def linked_recipe
      dataload_association(:linked_recipe).then do |recipe|
        recipe if recipe && (!recipe.retired? || current_user)
      end
    end
  end
end
