module Types
  class InventoryUnitEnum < Types::BaseEnum
    values_from InventoryItem.units.values
  end
end
