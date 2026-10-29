module Mutations
  class InventoryItemMutation < BaseMutation
    field :inventory_item, Types::InventoryItemType

    private
      def save(item, input)
        attrs = input.to_h
        recipe_id = attrs.delete(:recipe_id)
        item.assign_attributes(attrs.merge(recipe: recipe_id.presence && Recipe.find(recipe_id)))
        item.save ? { inventory_item: item, errors: [] } : { inventory_item: nil, errors: user_errors(item) }
      end
  end
end
