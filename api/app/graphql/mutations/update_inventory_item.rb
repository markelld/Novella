module Mutations
  class UpdateInventoryItem < InventoryItemMutation
    argument :id, ID
    argument :input, Types::InventoryItemInputType

    def resolve(id:, input:) = save(InventoryItem.find(id), input)
  end
end
