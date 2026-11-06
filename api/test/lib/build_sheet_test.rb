require "test_helper"

class BuildSheetTest < ActiveSupport::TestCase
  setup { @sheet = BuildSheet.new(File.read(BuildSheet::DOC)) }

  def recipe(slug) = @sheet.to_h["recipes"].find { it["slug"] == slug } || flunk("no recipe #{slug}")

  test "menu.json is up to date with docs/build-sheet.md" do
    assert_equal JSON.parse(File.read(BuildSheet::OUT)), JSON.parse(JSON.generate(@sheet.to_h)),
      "db/seeds/menu.json is stale. Run `bin/rails menu:convert`."
  end

  test "each drink's full, service and draft builds merge into one recipe, service first" do
    assert_equal %w[service draft full], recipe("passionfruit-verbena")["builds"].map { it["kind"] }
    negroni = recipe("negroni")
    assert_equal [ "classics", "Gin or Mezcal", 1500 ], negroni.values_at("section", "base_spirit", "price_cents")
    assert_equal({ "quantity" => 3.5, "unit" => "oz", "ingredient" => "Batch", "linked_recipe" => "negroni-batch" },
      negroni.dig("builds", 0, "lines", 0))
  end

  test "reads heavy pours, liters plus ml, and line notes" do
    assert recipe("paw-paw-verdita").dig("builds", 0, "lines", 1)["heavy"]
    assert_equal 1.8, recipe("cara-cara-batch").dig("builds", 0, "lines", 2)["quantity"]
    soda = recipe("cara-cara").dig("builds", 0, "lines", 3)
    assert_equal [ "Soda", "in bottom of glass", "Soda Water" ], soda.values_at("ingredient", "note", "item")
  end

  test "batches get yields; sizes of one batch are one recipe" do
    assert_equal [ [ "Full batch", 100 ], [ "1 L bottle", 18 ] ], recipe("negroni-batch")["builds"].map { it.values_at("label", "yield_count") }
    assert_equal "prep", recipe("negroni-dilution-mix")["kind"]
  end

  test "drinks without a written spec are left out and reported" do
    recipes = @sheet.to_h["recipes"]
    assert_nil recipes.find { it["slug"] == "manhattan" }
    assert_equal 1, recipes.count { it["name"] == "Negroni" }
    assert recipes.all? { it["builds"].any? { |build| build["lines"].any? } }
    assert_includes @sheet.skipped, "Manhattan: no written spec in the doc."
  end

  test "LATER is in development, the menu sets on_menu" do
    assert_equal "in_development", recipe("tea")["status"]
    on_menu = @sheet.to_h["recipes"].select { it["on_menu"] }.map { it["slug"] }
    assert_equal %w[paw-paw-verdita white-guava-tom-kha lulo-margarita], on_menu
  end
end
