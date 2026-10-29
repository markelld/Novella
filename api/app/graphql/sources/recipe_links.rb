module Sources
  # Batches loads the recipes linked through build lines, in either direction:
  #   :linked  → the batches & preps a recipe's lines point at
  #   :used_in → the recipes whose lines point at this one
  class RecipeLinks < GraphQL::Dataloader::Source
    def initialize(direction, include_retired)
      @direction = direction
      @include_retired = include_retired
    end

    def fetch(recipe_ids)
      key, other = @direction == :linked ? [ "builds.recipe_id", :linked_recipe_id ] : [ :linked_recipe_id, "builds.recipe_id" ]
      pairs = BuildLine.joins(:build).where(key => recipe_ids).where.not(linked_recipe_id: nil).distinct.pluck(key, other)

      recipes = Recipe.where(id: pairs.map(&:last))
      recipes = recipes.where.not(status: "retired") unless @include_retired
      recipes = recipes.ordered.index_by(&:id)

      grouped = pairs.group_by(&:first)
      recipe_ids.map { |id| Array(grouped[id]).filter_map { |(_, other_id)| recipes[other_id] }.uniq.sort_by { recipes.keys.index(it.id) } }
    end
  end
end
