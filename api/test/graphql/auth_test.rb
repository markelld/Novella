require "test_helper"

class AuthTest < ActiveSupport::TestCase
  ME = "{ me { name role mustChangePassword } }"
  USERS = "{ users { name } }"
  CHANGE_PASSWORD = <<~GQL
    mutation($current: String!, $new: String!) {
      changePassword(currentPassword: $current, newPassword: $new) { user { mustChangePassword } errors { field message } }
    }
  GQL

  test "me is null when signed out" do
    result = execute(ME)
    assert_nil result.dig("data", "me")
    assert_nil result["errors"]
  end

  test "me returns the signed-in user" do
    result = execute(ME, user: users(:bartender))
    assert_equal({ "name" => "Ben Bartender", "role" => "BARTENDER", "mustChangePassword" => false }, result.dig("data", "me"))
  end

  test "users is UNAUTHENTICATED when signed out" do
    assert_error_code "UNAUTHENTICATED", execute(USERS)
  end

  test "users is FORBIDDEN for bartenders" do
    assert_error_code "FORBIDDEN", execute(USERS, user: users(:bartender))
  end

  test "users lists staff for managers" do
    names = execute(USERS, user: users(:head_bartender)).dig("data", "users").map { it["name"] }
    assert_includes names, "Ben Bartender"
  end

  test "changePassword needs a signed-in user" do
    assert_error_code "UNAUTHENTICATED", execute(CHANGE_PASSWORD, variables: { current: "x", new: "y" })
  end

  test "changePassword can't clear a temporary password with a blank one" do
    ben = users(:bartender)
    ben.update!(must_change_password: true)
    result = execute(CHANGE_PASSWORD, user: ben, variables: { current: "password123", new: "" }).dig("data", "changePassword")
    assert_equal "newPassword", result.dig("errors", 0, "field")
    assert ben.reload.must_change_password?
  end

  test "changePassword rejects a wrong current password" do
    result = execute(CHANGE_PASSWORD, user: users(:bartender), variables: { current: "nope", new: "newpassword1" })
    assert_equal "currentPassword", result.dig("data", "changePassword", "errors", 0, "field")
  end

  test "changePassword validates the new password" do
    result = execute(CHANGE_PASSWORD, user: users(:bartender), variables: { current: "password123", new: "short" })
    assert_equal "newPassword", result.dig("data", "changePassword", "errors", 0, "field")
  end

  test "changePassword clears must_change_password and ends other sessions" do
    user = users(:bartender)
    user.update!(must_change_password: true)
    current = Session.start_for(user, remember: false)
    Session.start_for(user, remember: true)

    result = execute(CHANGE_PASSWORD, user: user, variables: { current: "password123", new: "brand-new-pass" },
                     context: { current_session: current })

    assert_equal false, result.dig("data", "changePassword", "user", "mustChangePassword")
    assert_equal [ current.id ], user.sessions.reload.pluck(:id)
    assert user.reload.authenticate("brand-new-pass")
  end

  test "deactivating a user ends their sessions" do
    user = users(:bartender)
    Session.start_for(user, remember: true)
    user.update!(active: false)
    assert_empty user.sessions.reload
  end
end
