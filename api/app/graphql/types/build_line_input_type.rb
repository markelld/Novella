module Types
  class BuildLineInputType < Types::BaseInputObject
    graphql_name "BuildLineInput"

    argument :quantity, Float, required: false
    argument :heavy, Boolean, required: false, default_value: false
    argument :unit, Types::UnitEnum, required: false
    argument :ingredient, String
    argument :note, String, required: false
    argument :linked_recipe_id, ID, required: false
    argument :inventory_item_id, ID, required: false
  end
end
