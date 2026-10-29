module Mutations
  class ArchiveInventoryItem < InventoryItemMutation
    argument :id, ID

    def resolve(id:)
      item = InventoryItem.find(id)
      item.update!(archived: true)
      { inventory_item: item, errors: [] }
    end
  end
end
