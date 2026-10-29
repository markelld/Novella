module Types
  class InventoryCategoryEnum < Types::BaseEnum
    values_from InventoryItem.categories.values
  end
end
