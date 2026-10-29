require "json"

# Loads db/seeds/menu.json (converted from docs/build-sheet.md).
#
# Idempotent: recipes are matched by slug and their builds are replaced, so
# re-running after the doc changes updates specs in place. Inventory items are
# matched by name and only created, never overwritten: par, on hand, location
# and vendor belong to the managers once an item exists.
#
# Placeholder data uses a "sample-" slug / "Sample " name prefix and is removed
# once the file no longer contains it.
class MenuSeed
  SAMPLE_SLUG = "sample-"
  SAMPLE_NAME = "Sample "

  attr_reader :unmatched_lines

  def self.load(path = Rails.root.join("db/seeds/menu.json"), io: $stdout)
    new(JSON.parse(File.read(path)), io: io).tap(&:load)
  end

  def initialize(data, io: $stdout)
    @data = data
    @io = io
    @unmatched_lines = []
  end

  def load
    ApplicationRecord.transaction do
      recipes = upsert_recipes
      upsert_inventory(recipes)
      replace_builds(recipes)
      remove_stale_samples
    end
    report
  end

  private
    def recipe_rows = @data.fetch("recipes", [])
    def inventory_rows = @data.fetch("inventory", [])

    def upsert_recipes
      recipe_rows.each_with_index.to_h do |row, index|
        recipe = Recipe.find_or_initialize_by(slug: row.fetch("slug"))
        recipe.assign_attributes(
          name: row.fetch("name"),
          kind: row.fetch("kind"),
          section: row["section"],
          status: row.fetch("status", "active"),
          base_spirit: row["base_spirit"],
          description: row["description"],
          price_cents: row["price_cents"],
          on_menu: row.fetch("on_menu", false),
          shelf_life: row["shelf_life"],
          position: index
        )
        recipe.save!
        [ recipe.slug, recipe ]
      end
    end

    def upsert_inventory(recipes)
      inventory_rows.each do |row|
        item = InventoryItem.where("lower(name) = ?", row.fetch("name").downcase).first
        recipe = row["recipe"] && recipes.fetch(row["recipe"]) { raise ArgumentError, "Inventory #{row['name']}: unknown recipe #{row['recipe']}" }

        if item
          # Keep the managers' numbers; only refresh what the doc defines.
          item.update!(category: row.fetch("category"), unit: row.fetch("unit", item.unit), recipe: recipe || item.recipe)
        else
          InventoryItem.create!(
            name: row.fetch("name"), category: row.fetch("category"), unit: row.fetch("unit", "btl"),
            location: row["location"], recipe: recipe, par: 0, on_hand: 0
          )
        end
      end
    end

    def replace_builds(recipes)
      items_by_name = InventoryItem.current.index_by { it.name.downcase }

      recipe_rows.each do |row|
        recipe = recipes.fetch(row.fetch("slug"))
        recipe.builds.destroy_all
        row.fetch("builds", []).each_with_index do |build_row, build_index|
          build = recipe.builds.create!(
            build_row.slice("kind", "label", "yield_count", "volume_oz", "style", "glass", "ice", "garnish", "instructions", "notes")
              .merge("position" => build_index)
          )
          build_row.fetch("lines", []).each_with_index do |line, line_index|
            create_line(recipe, build, line, line_index, recipes, items_by_name)
          end
        end
      end
    end

    def create_line(recipe, build, line, position, recipes, items_by_name)
      linked = line["linked_recipe"] && recipes.fetch(line["linked_recipe"]) do
        raise ArgumentError, "#{recipe.slug}: line #{line['ingredient']} links unknown recipe #{line['linked_recipe']}"
      end
      # "item" names the inventory bottle when the doc's wording differs from it.
      item = items_by_name[line.fetch("item", line.fetch("ingredient")).downcase]
      @unmatched_lines << "#{recipe.name} (#{build.label || build.kind}): #{line['ingredient']}" unless item || linked

      build.lines.create!(
        position: position,
        quantity: line["quantity"],
        heavy: line.fetch("heavy", false),
        unit: line["unit"],
        ingredient: line.fetch("ingredient"),
        note: line["note"],
        linked_recipe: linked,
        inventory_item: item
      )
    end

    def remove_stale_samples
      slugs = recipe_rows.map { it["slug"] }
      names = inventory_rows.map { it["name"].downcase }

      InventoryItem.where("name LIKE ?", "#{SAMPLE_NAME}%").reject { names.include?(it.name.downcase) }.each(&:destroy!)
      Recipe.where("slug LIKE ?", "#{SAMPLE_SLUG}%").where.not(slug: slugs).destroy_all
    end

    def report
      @io.puts "Seeded #{recipe_rows.size} recipes and #{inventory_rows.size} inventory items."
      return if @unmatched_lines.empty?

      @io.puts "#{@unmatched_lines.size} lines didn't match an inventory item by name (review these):"
      @unmatched_lines.each { @io.puts "  - #{it}" }
    end
end
