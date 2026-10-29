module Types
  class InventoryItemInputType < Types::BaseInputObject
    graphql_name "InventoryItemInput"

    argument :name, String
    argument :category, Types::InventoryCategoryEnum
    argument :unit, Types::InventoryUnitEnum
    argument :par, Float, required: false, default_value: 0
    argument :location, String, required: false
    argument :vendor, String, required: false
    argument :recipe_id, ID, required: false, description: "Links a house batch or prep to its recipe."
  end
end
