# The call classics the build sheet lists without a spec. They were seeded as
# empty "needs spec" recipes; the converter no longer emits them.
class RemoveRecipesWithoutSpecs < ActiveRecord::Migration[8.1]
  SLUGS = %w[
    corpse-reviver-2 corn-and-oil jack-rose standard-old-fashioned hotel-nacional last-word manhattan negroni-call
    pisco-sour clover-club southside gin-fizz mojito vieux-carre sidecar
  ].freeze

  def up
    quoted = SLUGS.map { connection.quote(it) }.join(", ")
    execute <<~SQL
      DELETE FROM recipes
      WHERE status = 'needs_spec' AND slug IN (#{quoted})
        AND NOT EXISTS (SELECT 1 FROM builds WHERE builds.recipe_id = recipes.id)
    SQL
  end

  def down
    # Re-add by writing specs in docs/build-sheet.md and re-seeding.
  end
end
