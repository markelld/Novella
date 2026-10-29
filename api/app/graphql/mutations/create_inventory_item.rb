module Mutations
  class CreateInventoryItem < InventoryItemMutation
    argument :input, Types::InventoryItemInputType

    def resolve(input:) = save(InventoryItem.new, input)
  end
end
