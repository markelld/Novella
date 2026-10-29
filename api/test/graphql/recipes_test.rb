require "test_helper"

class RecipesTest < ActiveSupport::TestCase
  setup do
    load_sample_menu
    Recipe.find_by!(slug: "sample-old-fashioned").update!(status: "retired")
  end

  def slugs(result) = result.dig("data", "recipes").map { it["slug"] }

  test "recipes are public and hide retired ones" do
    result = execute("{ recipes { slug name } }")
    assert_nil result["errors"]
    assert_includes slugs(result), "sample-negroni"
    assert_not_includes slugs(result), "sample-old-fashioned"
  end

  test "staff can include retired recipes" do
    result = execute("{ recipes(includeRetired: true) { slug } }", user: users(:bartender))
    assert_includes slugs(result), "sample-old-fashioned"
  end

  test "includeRetired is UNAUTHENTICATED when signed out" do
    assert_error_code "UNAUTHENTICATED", execute("{ recipes(includeRetired: true) { slug } }")
  end

  test "recipe(slug) returns null for a retired recipe when signed out" do
    assert_nil execute('{ recipe(slug: "sample-old-fashioned") { name } }').dig("data", "recipe")
    assert_equal "Sample Old Fashioned",
      execute('{ recipe(slug: "sample-old-fashioned") { name } }', user: users(:bartender)).dig("data", "recipe", "name")
  end

  test "recipes filter by kind and section" do
    assert_equal %w[sample-negroni-batch], slugs(execute("{ recipes(kind: BATCH) { slug } }"))
    assert_equal %w[sample-highball], slugs(execute("{ recipes(section: CARBONATED) { slug } }"))
  end

  test "search matches ingredients as well as names" do
    assert_includes slugs(execute('{ recipes(search: "lemon juice") { slug } }')), "sample-highball"
    assert_includes slugs(execute('{ recipes(search: "gin or mez") { slug } }')), "sample-negroni"
  end

  test "builds, lines, linked recipes and used in" do
    result = execute(<<~GQL)
      {
        recipe(slug: "sample-negroni") {
          builds { kind lines { quantity heavy unit ingredient linkedRecipe { slug } } }
          linkedRecipes { slug }
        }
        batch: recipe(slug: "sample-negroni-batch") { usedIn { slug } builds { label yieldCount } }
      }
    GQL
    negroni = result.dig("data", "recipe")
    assert_equal %w[SERVICE FULL], negroni["builds"].map { it["kind"] }
    service_line = negroni.dig("builds", 0, "lines", 0)
    assert_equal({ "quantity" => 3.5, "heavy" => false, "unit" => "OZ", "ingredient" => "Negroni Batch",
                   "linkedRecipe" => { "slug" => "sample-negroni-batch" } }, service_line)
    assert negroni.dig("builds", 1, "lines", 0, "heavy")
    assert_equal [ { "slug" => "sample-negroni-batch" } ], negroni["linkedRecipes"]
    assert_equal [ { "slug" => "sample-negroni" } ], result.dig("data", "batch", "usedIn")
    assert_equal [ [ "Full batch", 67 ], [ "1 L bottle", 9 ] ], result.dig("data", "batch", "builds").map { [ it["label"], it["yieldCount"] ] }
  end

  STAFF_FIELDS = {
    "inventoryItems" => "inventoryItems { name }",
    "inventoryItem" => "inventoryItem { name }",
    "updatedAt" => "updatedAt",
    "updatedBy" => "updatedBy { name }"
  }.freeze

  STAFF_FIELDS.each do |name, selection|
    test "#{name} is UNAUTHENTICATED when signed out" do
      result = execute(%({ recipe(slug: "sample-negroni-batch") { name #{selection} } }))
      assert_error_code "UNAUTHENTICATED", result
      assert_nil result.dig("data", "recipe", name)
    end
  end

  test "staff see what a recipe pulls from inventory" do
    result = execute('{ recipe(slug: "sample-negroni") { inventoryItems { name } } }', user: users(:bartender))
    names = result.dig("data", "recipe", "inventoryItems").map { it["name"] }
    assert_equal [ "Sample Campari", "Sample Gin", "Sample Negroni Batch", "Sample Sweet Vermouth" ], names
  end

  test "staff see a batch's stocked item" do
    result = execute('{ recipe(slug: "sample-negroni-batch") { inventoryItem { name category } } }', user: users(:bartender))
    assert_equal({ "name" => "Sample Negroni Batch", "category" => "BATCHES" }, result.dig("data", "recipe", "inventoryItem"))
  end
end

class DefaultBuildTest < ActiveSupport::TestCase
  setup { MenuSeed.load(io: StringIO.new) }

  def default_build(slug)
    execute(%({ recipe(slug: "#{slug}") { defaultBuild { kind label volumeOz lines { quantity unit ingredient } } } })).dig("data", "recipe", "defaultBuild")
  end

  test "Negroni's default build is the service build: 3.5 oz Batch + 2 drops saline" do
    build = default_build("negroni")
    assert_equal "SERVICE", build["kind"]
    assert_equal [ [ 3.5, "OZ", "Batch" ], [ 2.0, "DROPS", "Saline Solution" ] ], build["lines"].map { it.values_at("quantity", "unit", "ingredient") }
  end

  test "the service build's volume is the one shown" do
    assert_equal 6.0, default_build("espresso-martini")["volumeOz"]
  end

  test "call classics and batches default to their first build" do
    assert_equal "FULL", default_build("sazerac")["kind"]
    assert_equal "Full batch", default_build("negroni-batch")["label"]
    assert_nil default_build("manhattan")
  end
end
