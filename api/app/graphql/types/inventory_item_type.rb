module Types
  class InventoryItemType < Types::BaseObject
    access :staff

    field :id, ID, null: false
    field :name, String, null: false
    field :category, Types::InventoryCategoryEnum, null: false
    field :unit, Types::InventoryUnitEnum, null: false
    field :par, Float, null: false
    field :on_hand, Float, null: false
    field :location, String
    field :vendor, String
    field :archived, Boolean, null: false
    field :below_par, Boolean, null: false, method: :below_par?
    field :recipe, Types::RecipeType

    def par = object.par.to_f.round(2)
    def on_hand = object.on_hand.to_f.round(2)
    def recipe = dataload_association(:recipe)
  end
end
