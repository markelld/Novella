module Types
  class CountEntryType < Types::BaseObject
    access :staff

    field :id, ID, null: false
    field :item, Types::InventoryItemType, null: false
    field :previous, Float, description: "On hand when the count started."
    field :quantity, Float, description: "Null until counted."
    field :counted_by, Types::UserType

    def item = dataload_association(:inventory_item)
    def previous = object.previous&.to_f&.round(2)
    def quantity = object.quantity&.to_f&.round(2)
    def counted_by = dataload_association(:counted_by)
  end
end
