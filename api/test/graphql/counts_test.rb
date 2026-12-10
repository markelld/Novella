require "test_helper"

class CountsTest < ActiveSupport::TestCase
  START = <<~GQL
    mutation($location: String) {
      startCount(location: $location) {
        resumed
        count { id label entries { id previous quantity item { name } } }
        errors { message }
      }
    }
  GQL
  SAVE = <<~GQL
    mutation($countId: ID!, $entries: [CountEntryInput!]!) {
      saveCountEntries(countId: $countId, entries: $entries) { entries { id quantity countedBy { name } } errors { message } }
    }
  GQL
  SUBMIT = "mutation($countId: ID!) { submitCount(countId: $countId) { count { status submittedAt } errors { message } } }"
  DISCARD = "mutation($countId: ID!) { discardCount(countId: $countId) { countId errors { message } } }"

  setup do
    load_sample_menu
    InventoryItem.find_by!(name: "Sample Campari").update!(on_hand: 2)
    InventoryItem.find_by!(name: "Sample Whisky").update!(on_hand: 3)
  end

  def start(location, user: users(:bartender))
    execute(START, user: user, variables: { location: location }).dig("data", "startCount")
  end

  test "counts are staff only" do
    assert_error_code "UNAUTHENTICATED", execute(START, variables: { location: "Back bar" })
    assert_error_code "UNAUTHENTICATED", execute("{ counts { id } }")
  end

  test "startCount creates entries for that location's items with their current on hand" do
    result = start("Back bar")
    assert_equal false, result["resumed"]
    assert_equal "Back bar", result.dig("count", "label")
    assert_equal [ [ "Sample Campari", 2.0 ], [ "Sample Whisky", 3.0 ] ],
      result.dig("count", "entries").map { [ it.dig("item", "name"), it["previous"] ] }
    assert result.dig("count", "entries").all? { it["quantity"].nil? }
  end

  test "a full count includes every current item" do
    InventoryItem.find_by!(name: "Sample Soda").update!(archived: true)
    entries = start(nil).dig("count", "entries")
    assert_equal InventoryItem.current.count, entries.size
    assert_not_includes entries.map { it.dig("item", "name") }, "Sample Soda"
  end

  test "startCount resumes the open count for that location, whoever started it" do
    first = start("Back bar", user: users(:head_bartender))
    again = start("Back bar")
    assert again["resumed"]
    assert_equal first.dig("count", "id"), again.dig("count", "id")
    assert_equal 1, Count.count
  end

  test "a full count can't start while a location count is open" do
    start("Back bar", user: users(:head_bartender))
    result = start(nil)
    assert_nil result["count"]
    assert_equal "A Back bar count is open (started by Hal Head). Finish or submit it first.", result.dig("errors", 0, "message")
  end

  test "a location count can't start while a full count is open" do
    start(nil, user: users(:head_bartender))
    result = start("Well")
    assert_nil result["count"]
    assert_match "A full count is open", result.dig("errors", 0, "message")
  end

  test "different locations can be counted at once" do
    start("Back bar")
    assert start("Well")["count"]
    assert_equal 2, Count.open.count
  end

  test "saveCountEntries records quantities and who counted" do
    entry_id = start("Back bar").dig("count", "entries", 0, "id")
    result = execute(SAVE, user: users(:bartender),
      variables: { countId: Count.last.id, entries: [ { countEntryId: entry_id, quantity: 1.75 } ] }).dig("data", "saveCountEntries")
    assert_equal [ { "id" => entry_id, "quantity" => 1.75, "countedBy" => { "name" => "Ben Bartender" } } ], result["entries"]
  end

  test "submitCount writes counted quantities to on hand and leaves uncounted items alone" do
    entries = start("Back bar").dig("count", "entries")
    campari = entries.find { it.dig("item", "name") == "Sample Campari" }
    count_id = Count.last.id
    execute(SAVE, user: users(:bartender), variables: { countId: count_id, entries: [ { countEntryId: campari["id"], quantity: 0.5 } ] })

    result = execute(SUBMIT, user: users(:bartender), variables: { countId: count_id }).dig("data", "submitCount")
    assert_equal "SUBMITTED", result.dig("count", "status")
    assert result.dig("count", "submittedAt")
    assert_equal 0.5, InventoryItem.find_by!(name: "Sample Campari").on_hand.to_f
    assert_equal 3.0, InventoryItem.find_by!(name: "Sample Whisky").on_hand.to_f
  end

  test "a submitted count can't be changed or submitted again" do
    entry_id = start("Back bar").dig("count", "entries", 0, "id")
    count_id = Count.last.id
    execute(SUBMIT, user: users(:bartender), variables: { countId: count_id })

    saved = execute(SAVE, user: users(:bartender), variables: { countId: count_id, entries: [ { countEntryId: entry_id, quantity: 9 } ] })
    assert_equal "This count was already submitted.", saved.dig("data", "saveCountEntries", "errors", 0, "message")
    again = execute(SUBMIT, user: users(:bartender), variables: { countId: count_id })
    assert_equal "This count was already submitted.", again.dig("data", "submitCount", "errors", 0, "message")
  end

  test "after submitting, the location can be counted again" do
    start("Back bar")
    execute(SUBMIT, user: users(:bartender), variables: { countId: Count.last.id })
    assert_equal false, start("Back bar")["resumed"]
  end

  test "discardCount deletes an open count and its entries, leaving stock alone" do
    count_id = start("Back bar").dig("count", "id")
    entry_id = Count.find(count_id).entries.first.id
    execute(SAVE, user: users(:bartender), variables: { countId: count_id, entries: [ { countEntryId: entry_id, quantity: 9 } ] })

    result = execute(DISCARD, user: users(:bartender), variables: { countId: count_id }).dig("data", "discardCount")
    assert_equal({ "countId" => count_id, "errors" => [] }, result)
    assert_not Count.exists?(count_id)
    assert_not CountEntry.exists?(entry_id)
    assert_equal 2, InventoryItem.find_by!(name: "Sample Campari").on_hand
    assert_equal false, start("Back bar")["resumed"], "the location is free to count again"
  end

  test "only whoever started a count, or a manager, can delete it" do
    other = User.create!(name: "Other Bartender", email_address: "other@example.test", role: "bartender", password: "password123")
    count_id = start("Back bar").dig("count", "id")

    assert_error_code "FORBIDDEN", execute(DISCARD, user: other, variables: { countId: count_id })
    assert_error_code "UNAUTHENTICATED", execute(DISCARD, variables: { countId: count_id })
    assert Count.exists?(count_id)

    assert_empty execute(DISCARD, user: users(:head_bartender), variables: { countId: count_id }).dig("data", "discardCount", "errors")
    assert_not Count.exists?(count_id)
  end

  test "a submitted count can't be deleted" do
    count_id = start("Back bar").dig("count", "id")
    execute(SUBMIT, user: users(:bartender), variables: { countId: count_id })

    message = execute(DISCARD, user: users(:admin), variables: { countId: count_id }).dig("data", "discardCount", "errors", 0, "message")
    assert_equal "This count was already submitted, so it can't be deleted.", message
    assert Count.exists?(count_id)
  end
end
