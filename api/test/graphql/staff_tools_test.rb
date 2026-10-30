require "test_helper"

class StaffToolsTest < ActiveSupport::TestCase
  setup { load_sample_menu }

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
    result = execute(CREATE_RECIPE, user: users(:head_bartender), variables: { input: RECIPE_INPUT }).dig("data", "createRecipe")
    assert_empty result["errors"]
    recipe = result["recipe"]
    assert_equal "paper-plane", recipe["slug"]
    assert_equal "Hal Head", recipe.dig("updatedBy", "name")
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
    result = execute(<<~GQL, user: users(:head_bartender), variables: { id: recipe.id, input: input })
      mutation($id: ID!, $input: RecipeInput!) { updateRecipe(id: $id, input: $input) { recipe { builds { kind lines { ingredient } } } errors { message } } }
    GQL
    assert_equal [ { "kind" => "SERVICE", "lines" => [ { "ingredient" => "Batch" } ] } ], result.dig("data", "updateRecipe", "recipe", "builds")
  end

  test "an invalid recipe leaves the old builds in place" do
    recipe = Recipe.find_by!(slug: "sample-negroni")
    result = execute(<<~GQL, user: users(:head_bartender), variables: { id: recipe.id, input: { name: "", kind: "COCKTAIL", builds: [] } })
      mutation($id: ID!, $input: RecipeInput!) { updateRecipe(id: $id, input: $input) { recipe { id } errors { field message } } }
    GQL
    assert_equal "name", result.dig("data", "updateRecipe", "errors", 0, "field")
    assert_equal 2, recipe.builds.reload.count
  end

  test "retireRecipe hides a recipe from the public" do
    id = Recipe.find_by!(slug: "sample-highball").id
    execute("mutation($id: ID!) { retireRecipe(id: $id) { recipe { status } } }", user: users(:head_bartender), variables: { id: id })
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

  def create(by, role, email: "new@example.com")
    execute(CREATE, user: users(by),
      variables: { input: { name: "New Hire", emailAddress: email, password: "temporary1", role: role } }).dig("data", "createUser")
  end

  def update(by, target, input) = execute(UPDATE, user: users(by), variables: { id: users(target).id, input: input }).dig("data", "updateUser")

  test "head bartenders add bartenders with a temporary password" do
    result = create(:head_bartender, "BARTENDER")
    assert_equal({ "name" => "New Hire", "role" => "BARTENDER", "mustChangePassword" => true }, result["user"])
    assert User.find_by!(email_address: "new@example.com").authenticate("temporary1")
  end

  test "bartenders can't manage staff" do
    assert_error_code "FORBIDDEN", execute(CREATE, user: users(:bartender),
      variables: { input: { name: "X", emailAddress: "x@example.com", password: "temporary1" } })
  end

  test "each role can only add the roles it's allowed to give out" do
    allowed = {
      head_bartender: %w[BARTENDER],
      director: %w[BARTENDER HEAD_BARTENDER],
      owner: %w[BARTENDER HEAD_BARTENDER BEVERAGE_DIRECTOR OWNER],
      admin: %w[BARTENDER HEAD_BARTENDER BEVERAGE_DIRECTOR OWNER ADMIN]
    }
    allowed.each do |by, roles|
      %w[BARTENDER HEAD_BARTENDER BEVERAGE_DIRECTOR OWNER ADMIN].each do |role|
        result = create(by, role, email: "#{by}-#{role.downcase}@example.com")
        if roles.include?(role)
          assert result["user"], "#{by} should be able to add #{role}"
        else
          assert_equal "role", result.dig("errors", 0, "field"), "#{by} shouldn't be able to add #{role}"
        end
      end
    end
  end

  test "assignableRoles and manageable tell the web app what to offer" do
    query = "{ me { assignableRoles } users { name manageable } }"
    data = execute(query, user: users(:director))["data"]
    assert_equal %w[BARTENDER HEAD_BARTENDER], data.dig("me", "assignableRoles")
    manageable = data["users"].to_h { [ it["name"], it["manageable"] ] }
    assert_equal({ "Ada Admin" => false, "Olive Owner" => false, "Dina Director" => false, "Hal Head" => true, "Ben Bartender" => true, "Ida Inactive" => true }, manageable)
  end

  test "nobody can change someone at or above their level, and only admins manage admins" do
    assert_equal "Hal Head", users(:head_bartender).name
    refute update(:director, :owner, { active: false })["user"]
    refute update(:head_bartender, :director, { active: false })["user"]
    refute update(:owner, :admin, { active: false })["user"]
    assert users(:admin).reload.active?

    assert update(:owner, :director, { role: "HEAD_BARTENDER" })["user"]
    assert_equal "role", update(:director, :bartender, { role: "BEVERAGE_DIRECTOR" }).dig("errors", 0, "field")
  end

  test "there's always at least one active owner" do
    second = User.create!(name: "Second Owner", email_address: "o2@example.com", password: "temporary1", role: "owner")
    assert update(:admin, :owner, { active: false })["user"]
    result = execute(UPDATE, user: users(:admin), variables: { id: second.id, input: { role: "BARTENDER" } }).dig("data", "updateUser")
    assert_equal "There has to be at least one active owner.", result.dig("errors", 0, "message")
    assert second.reload.owner?
  end

  test "nobody can demote or deactivate themselves" do
    me = users(:owner)
    assert_equal "role", update(:owner, :owner, { role: "BARTENDER" }).dig("errors", 0, "field")
    assert_equal "active", update(:owner, :owner, { active: false }).dig("errors", 0, "field")
    assert me.reload.owner? && me.active?
  end

  test "deactivating someone ends their sessions" do
    ben = users(:bartender)
    Session.start_for(ben, remember: true)
    assert_equal false, update(:head_bartender, :bartender, { active: false }).dig("user", "active")
    assert_empty ben.sessions.reload
  end

  test "duplicate emails come back as user errors" do
    result = create(:head_bartender, "BARTENDER", email: "BEN@example.com")
    assert_equal "emailAddress", result.dig("errors", 0, "field")
  end
end

class StaffCreateTaskTest < ActiveSupport::TestCase
  setup do
    Rails.application.load_tasks unless Rake::Task.task_defined?("staff:create")
    Rake::Task["staff:create"].reenable
  end

  test "staff:create makes an admin with a temporary password" do
    out = with_env("EMAIL" => "author@example.com", "NAME" => "App Author") do
      capture_io { Rake::Task["staff:create"].invoke }.first
    end
    user = User.find_by!(email_address: "author@example.com")
    assert user.admin? && user.must_change_password?
    assert user.authenticate(out[/Temporary password: (\S+)/, 1])
  end

  def with_env(vars)
    old = vars.keys.to_h { [ it, ENV[it] ] }
    vars.each { ENV[_1] = _2 }
    yield
  ensure
    old.each { ENV[_1] = _2 }
  end
end
