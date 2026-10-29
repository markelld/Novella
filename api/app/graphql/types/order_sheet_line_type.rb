module Types
  class OrderSheetLineType < Types::BaseObject
    access :staff

    field :item, Types::InventoryItemType, null: false
    field :suggested_order, Float, null: false, description: "par − on hand, rounded up to an orderable amount."

    def item = object
    def suggested_order = object.suggested_order.to_f
  end
end
