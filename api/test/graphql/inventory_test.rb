require "test_helper"

class InventoryTest < ActiveSupport::TestCase
  setup do
    load_sample_menu
    @gin = InventoryItem.find_by!(name: "Sample Gin")
    @gin.update!(par: 4, on_hand: 1.5, vendor: "Southern")
    InventoryItem.find_by!(name: "Sample Campari").update!(par: 2, on_hand: 0, vendor: "Southern")
    InventoryItem.find_by!(name: "Sample Negroni Batch").update!(par: 3, on_hand: 1.2)
    InventoryItem.find_by!(name: "Sample Whisky").update!(par: 2, on_hand: 5, vendor: "RNDC")
  end

  CREATE = <<~GQL
    mutation($input: InventoryItemInput!) {
      createInventoryItem(input: $input) { inventoryItem { name category unit par location } errors { field message } }
    }
  GQL

  test "inventory is UNAUTHENTICATED when signed out" do
    [ "{ inventoryItems { name } }", "{ inventorySummary { belowParCount } }", "{ orderSheet { vendor } }", "{ countLocations }" ].each do |query|
      assert_error_code "UNAUTHENTICATED", execute(query)
    end
  end

  test "bartenders can read inventory" do
    result = execute("{ inventoryItems(category: SPIRITS) { name par onHand belowPar } }", user: users(:bartender))
    gin = result.dig("data", "inventoryItems").find { it["name"] == "Sample Gin" }
    assert_equal({ "name" => "Sample Gin", "par" => 4.0, "onHand" => 1.5, "belowPar" => true }, gin)
  end

  test "search matches name, location and vendor; archived items are hidden" do
    names = ->(search) { execute(%({ inventoryItems(search: "#{search}") { name } }), user: users(:bartender)).dig("data", "inventoryItems").map { it["name"] } }
    assert_equal [ "Sample Campari", "Sample Gin" ], names.("southern")
    assert_includes names.("freezer"), "Sample Negroni Batch"
    @gin.update!(archived: true)
    assert_not_includes names.("southern"), "Sample Gin"
  end

  test "summary counts below par items and the last full count" do
    Count.create!(user: users(:head_bartender), status: "submitted", submitted_at: 1.day.ago)
    Count.create!(user: users(:bartender), location: "Well")
    result = execute("{ inventorySummary { belowParCount openCountsCount lastCount { user { name } } } }", user: users(:bartender))
    assert_equal({ "belowParCount" => 3, "openCountsCount" => 1, "lastCount" => { "user" => { "name" => "Hal Head" } } },
      result.dig("data", "inventorySummary"))
  end

  test "order sheet groups below-par items by vendor with par − on hand rounded up" do
    sheet = execute("{ orderSheet { vendor lines { item { name } suggestedOrder } } }", user: users(:bartender)).dig("data", "orderSheet")
    assert_equal [
      { "vendor" => "Southern", "lines" => [
        { "item" => { "name" => "Sample Campari" }, "suggestedOrder" => 2.0 },
        { "item" => { "name" => "Sample Gin" }, "suggestedOrder" => 3.0 }
      ] },
      { "vendor" => "No vendor", "lines" => [ { "item" => { "name" => "Sample Negroni Batch" }, "suggestedOrder" => 2.0 } ] }
    ], sheet
  end

  test "bartenders can't edit inventory" do
    result = execute(CREATE, user: users(:bartender), variables: { input: { name: "Aperol", category: "LIQUEURS", unit: "BTL" } })
    assert_error_code "FORBIDDEN", result
    assert_nil InventoryItem.find_by(name: "Aperol")
  end

  test "managers create, update and archive items" do
    result = execute(CREATE, user: users(:head_bartender),
      variables: { input: { name: "Aperol", category: "LIQUEURS", unit: "BTL", par: 3, location: "Back bar" } })
    assert_equal({ "name" => "Aperol", "category" => "LIQUEURS", "unit" => "BTL", "par" => 3.0, "location" => "Back bar" },
      result.dig("data", "createInventoryItem", "inventoryItem"))

    item = InventoryItem.find_by!(name: "Aperol")
    batch = Recipe.find_by!(slug: "sample-negroni-batch")
    result = execute(<<~GQL, user: users(:head_bartender), variables: { id: item.id, input: { name: "Aperol", category: "LIQUEURS", unit: "BTL", par: 5, vendor: "RNDC", recipeId: batch.id } })
      mutation($id: ID!, $input: InventoryItemInput!) { updateInventoryItem(id: $id, input: $input) { inventoryItem { par vendor recipe { slug } } errors { message } } }
    GQL
    assert_equal({ "par" => 5.0, "vendor" => "RNDC", "recipe" => { "slug" => "sample-negroni-batch" } }, result.dig("data", "updateInventoryItem", "inventoryItem"))

    execute("mutation($id: ID!) { archiveInventoryItem(id: $id) { inventoryItem { archived } } }", user: users(:head_bartender), variables: { id: item.id })
    assert item.reload.archived?
  end

  test "validation problems come back as user errors" do
    result = execute(CREATE, user: users(:head_bartender), variables: { input: { name: "sample gin", category: "SPIRITS", unit: "BTL" } })
    assert_nil result["errors"]
    assert_equal [ { "field" => "name", "message" => "Name has already been taken" } ], result.dig("data", "createInventoryItem", "errors")
  end
end
