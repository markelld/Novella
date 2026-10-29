module Sources
  # "Pulls from inventory": the items a recipe's build lines pour from, plus the
  # stocked items of the batches & preps those lines link to.
  class PullsFromInventory < GraphQL::Dataloader::Source
    def fetch(recipe_ids)
      direct = BuildLine.joins(:build).where(builds: { recipe_id: recipe_ids }).where.not(inventory_item_id: nil)
        .distinct.pluck("builds.recipe_id", :inventory_item_id)
      linked = BuildLine.joins(:build).joins("JOIN inventory_items ON inventory_items.recipe_id = build_lines.linked_recipe_id")
        .where(builds: { recipe_id: recipe_ids }).distinct.pluck("builds.recipe_id", "inventory_items.id")

      pairs = direct + linked
      items = InventoryItem.current.where(id: pairs.map(&:last)).order(:name).index_by(&:id)
      grouped = pairs.group_by(&:first)
      recipe_ids.map { |id| Array(grouped[id]).filter_map { items[it.last] }.uniq.sort_by(&:name) }
    end
  end
end
