module Mutations
  class RecipeMutation < BaseMutation
    field :recipe, Types::RecipeType

    private
      # Builds and lines are replaced wholesale, the same way the seed does it.
      def save(recipe, input)
        attrs = input.to_h
        builds = attrs.delete(:builds) || []
        attrs[:slug] = nil if attrs[:slug].blank?

        Recipe.transaction do
          recipe.assign_attributes(attrs.merge(updated_by: current_user))
          recipe.builds.destroy_all if recipe.persisted?
          builds.each_with_index do |build, index|
            lines = build.delete(:lines) || []
            new_build = recipe.builds.build(build.merge(position: index))
            lines.each_with_index { |line, line_index| new_build.lines.build(line.merge(position: line_index)) }
          end
          raise ActiveRecord::Rollback unless recipe.save
        end

        recipe.errors.any? ? { recipe: nil, errors: user_errors(recipe) } : { recipe: recipe, errors: [] }
      end
  end
end
