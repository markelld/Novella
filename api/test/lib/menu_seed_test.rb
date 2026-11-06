require "test_helper"

class MenuSeedTest < ActiveSupport::TestCase
  def seed(data = nil)
    data ? MenuSeed.new(data, io: StringIO.new).load : load_sample_menu
  end

  def counts = [ Recipe.count, Build.count, BuildLine.count, InventoryItem.count ]

  test "seeding twice doesn't duplicate anything" do
    seed
    before = counts
    seed
    assert_equal before, counts
  end

  test "the real menu seeds twice without duplicating anything" do
    MenuSeed.load(io: StringIO.new)
    before = counts
    MenuSeed.load(io: StringIO.new)
    assert_equal before, counts
    assert_operator Recipe.count, :>, 30
  end

  test "re-seeding keeps managers' par, on hand, location and vendor" do
    seed
    gin = InventoryItem.find_by!(name: "Sample Gin")
    gin.update!(par: 4, on_hand: 2.5, location: "Back bar", vendor: "Southern")
    seed
    assert_equal [ 4, 2.5, "Back bar", "Southern" ], gin.reload.values_at(:par, :on_hand, :location, :vendor).map { it.is_a?(BigDecimal) ? it.to_f : it }
  end

  test "re-seeding replaces builds from the file" do
    seed
    negroni = Recipe.find_by!(slug: "sample-negroni")
    negroni.builds.first.lines.first.update!(quantity: 99)
    seed
    assert_equal 3.5, negroni.reload.builds.first.lines.first.quantity.to_f
  end

  test "links lines to batches and to inventory items by name" do
    seed
    line = Recipe.find_by!(slug: "sample-negroni-batch").builds.first.lines.first
    assert_equal "Sample Gin", line.inventory_item.name
    assert_equal "sample-negroni-dilution-mix", Recipe.find_by!(slug: "sample-negroni-batch").builds.first.lines.last.linked_recipe.slug
  end

  test "a line's item names the bottle when the doc's wording differs" do
    seed(
      "recipes" => [ { "slug" => "x", "name" => "X", "kind" => "cocktail", "builds" => [
        { "kind" => "service", "lines" => [ { "quantity" => 3, "unit" => "drops", "ingredient" => "Saline", "item" => "Saline Solution" } ] }
      ] } ],
      "inventory" => [ { "name" => "Saline Solution", "category" => "preps" } ]
    )
    assert_equal "Saline Solution", BuildLine.sole.inventory_item.name
    assert_equal "Saline", BuildLine.sole.ingredient
  end

  test "sample data is removed once the file no longer has it" do
    seed
    seed(
      "recipes" => [ { "slug" => "negroni", "name" => "Negroni", "kind" => "cocktail", "section" => "classics", "builds" => [] } ],
      "inventory" => [ { "name" => "Campari", "category" => "liqueurs" } ]
    )
    assert_equal %w[negroni], Recipe.pluck(:slug)
    assert_equal %w[Campari], InventoryItem.pluck(:name)
  end

  test "reports lines that match no inventory item" do
    assert_includes seed.unmatched_lines, "Sample Highball (Full build): Lemon juice"
  end
end
