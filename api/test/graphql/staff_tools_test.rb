require "test_helper"

class StaffToolsTest < ActiveSupport::TestCase
  setup { MenuSeed.load(io: StringIO.new) }

  LOG = <<~GQL
    mutation($buildId: ID!, $cocktails: Int) {
      logBatch(buildId: $buildId, cocktails: $cocktails) { batchLog { label cocktails user { name } } errors { message } }
    }
  GQL

  RECIPE_INPUT = {
    name: "Paper Plane", kind: "COCKTAIL", section: "ROTATING", baseSpirit: "Bourbon", priceCents: 1500,
    builds: [ { kind: "FULL", style: "SHAKEN", glass: "Coupe", lines: [
      { quantity: 0.75, unit: "OZ", ingredient: "Bourbon" },
      { quantity: 0.75, unit: "OZ", ingredient: "Aperol" },
      { ingredient: "Expressed lemon", note: "garnish" }
    ] } ]
  }.freeze
  CREATE_RECIPE = <<~GQL
    mutation($input: RecipeInput!) {
      createRecipe(input: $input) { recipe { id slug builds { kind lines { quantity unit ingredient } } updatedBy { name } } errors { field message } }
    }
  GQL

  test "staff log a batch made" do
    build = Recipe.find_by!(slug: "sample-negroni-batch").builds.first
    result = execute(LOG, user: users(:bartender), variables: { buildId: build.id, cocktails: 67 }).dig("data", "logBatch", "batchLog")
    assert_equal({ "label" => "Full batch", "cocktails" => 67, "user" => { "name" => "Ben Bartender" } }, result)

    logs = execute('{ recipe(slug: "sample-negroni-batch") { batchLogs { label } } }', user: users(:bartender))
    assert_equal [ { "label" => "Full batch" } ], logs.dig("data", "recipe", "batchLogs")
  end

  test "logging a batch and reading logs need a sign-in" do
    build = Recipe.find_by!(slug: "sample-negroni-batch").builds.first
    assert_error_code "UNAUTHENTICATED", execute(LOG, variables: { buildId: build.id })
    assert_error_code "UNAUTHENTICATED", execute('{ recipe(slug: "sample-negroni-batch") { batchLogs { label } } }')
  end

  test "managers create recipes with nested builds and lines" do
    result = execute(CREATE_RECIPE, user: users(:manager), variables: { input: RECIPE_INPUT }).dig("data", "createRecipe")
    assert_empty result["errors"]
    recipe = result["recipe"]
    assert_equal "paper-plane", recipe["slug"]
    assert_equal "Marta Manager", recipe.dig("updatedBy", "name")
    assert_equal [ 0.75, "OZ", "Bourbon" ], recipe.dig("builds", 0, "lines", 0).values_at("quantity", "unit", "ingredient")
    assert_equal 3, recipe.dig("builds", 0, "lines").size
  end

  test "bartenders can't create, edit or retire recipes" do
    assert_error_code "FORBIDDEN", execute(CREATE_RECIPE, user: users(:bartender), variables: { input: RECIPE_INPUT })
    id = Recipe.find_by!(slug: "sample-negroni").id
    assert_error_code "FORBIDDEN", execute("mutation($id: ID!) { retireRecipe(id: $id) { recipe { status } } }", user: users(:bartender), variables: { id: id })
  end

  test "updateRecipe replaces builds" do
    recipe = Recipe.find_by!(slug: "sample-negroni")
    input = { name: "Sample Negroni", kind: "COCKTAIL", section: "CLASSICS", builds: [ { kind: "SERVICE", lines: [ { quantity: 3, unit: "OZ", ingredient: "Batch" } ] } ] }
    result = execute(<<~GQL, user: users(:manager), variables: { id: recipe.id, input: input })
      mutation($id: ID!, $input: RecipeInput!) { updateRecipe(id: $id, input: $input) { recipe { builds { kind lines { ingredient } } } errors { message } } }
    GQL
    assert_equal [ { "kind" => "SERVICE", "lines" => [ { "ingredient" => "Batch" } ] } ], result.dig("data", "updateRecipe", "recipe", "builds")
  end

  test "an invalid recipe leaves the old builds in place" do
    recipe = Recipe.find_by!(slug: "sample-negroni")
    result = execute(<<~GQL, user: users(:manager), variables: { id: recipe.id, input: { name: "", kind: "COCKTAIL", builds: [] } })
      mutation($id: ID!, $input: RecipeInput!) { updateRecipe(id: $id, input: $input) { recipe { id } errors { field message } } }
    GQL
    assert_equal "name", result.dig("data", "updateRecipe", "errors", 0, "field")
    assert_equal 2, recipe.builds.reload.count
  end

  test "retireRecipe hides a recipe from the public" do
    id = Recipe.find_by!(slug: "sample-highball").id
    execute("mutation($id: ID!) { retireRecipe(id: $id) { recipe { status } } }", user: users(:manager), variables: { id: id })
    assert_nil execute('{ recipe(slug: "sample-highball") { name } }').dig("data", "recipe")
  end
end

class StaffManagementTest < ActiveSupport::TestCase
  CREATE = <<~GQL
    mutation($input: CreateUserInput!) { createUser(input: $input) { user { name role mustChangePassword } errors { field message } } }
  GQL
  UPDATE = <<~GQL
    mutation($id: ID!, $input: UpdateUserInput!) { updateUser(id: $id, input: $input) { user { role active } errors { field message } } }
  GQL

  test "managers add staff with a temporary password" do
    result = execute(CREATE, user: users(:manager),
      variables: { input: { name: "New Hire", emailAddress: "new@example.com", password: "temporary1", role: "BARTENDER" } })
    assert_equal({ "name" => "New Hire", "role" => "BARTENDER", "mustChangePassword" => true }, result.dig("data", "createUser", "user"))
    assert User.find_by!(email_address: "new@example.com").authenticate("temporary1")
  end

  test "bartenders can't manage staff" do
    assert_error_code "FORBIDDEN", execute(CREATE, user: users(:bartender),
      variables: { input: { name: "X", emailAddress: "x@example.com", password: "temporary1" } })
  end

  test "managers can't demote or deactivate themselves" do
    me = users(:manager)
    demote = execute(UPDATE, user: me, variables: { id: me.id, input: { role: "BARTENDER" } }).dig("data", "updateUser")
    assert_equal "role", demote.dig("errors", 0, "field")
    deactivate = execute(UPDATE, user: me, variables: { id: me.id, input: { active: false } }).dig("data", "updateUser")
    assert_equal "active", deactivate.dig("errors", 0, "field")
    assert me.reload.manager? && me.active?
  end

  test "deactivating someone ends their sessions" do
    ben = users(:bartender)
    Session.start_for(ben, remember: true)
    result = execute(UPDATE, user: users(:manager), variables: { id: ben.id, input: { active: false } })
    assert_equal false, result.dig("data", "updateUser", "user", "active")
    assert_empty ben.sessions.reload
  end

  test "duplicate emails come back as user errors" do
    result = execute(CREATE, user: users(:manager),
      variables: { input: { name: "Dup", emailAddress: "BEN@example.com", password: "temporary1" } })
    assert_equal "emailAddress", result.dig("data", "createUser", "errors", 0, "field")
  end
end
