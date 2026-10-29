require "test_helper"

class SignInTest < ActionDispatch::IntegrationTest
  SIGN_IN = <<~GQL
    mutation($email: String!, $password: String!, $remember: Boolean) {
      signIn(emailAddress: $email, password: $password, rememberMe: $remember) { user { name } errors { message } }
    }
  GQL

  def gql(query, variables = {})
    post "/graphql", params: { query: query, variables: variables }.to_json, headers: { "Content-Type" => "application/json" }
    response.parsed_body
  end

  def session_cookie_header
    Array(response.headers["set-cookie"]).flat_map { it.split("\n") }.find { it.start_with?("session_id=") }
  end

  test "signIn sets an httpOnly, SameSite=Lax browser-session cookie" do
    body = gql(SIGN_IN, email: "ben@example.com", password: "password123")

    assert_equal "Ben Bartender", body.dig("data", "signIn", "user", "name")
    header = session_cookie_header
    assert header, "expected a session_id cookie"
    assert_match(/httponly/i, header)
    assert_match(/samesite=lax/i, header)
    assert_no_match(/expires=/i, header)
    assert_equal "Ben Bartender", gql("{ me { name } }").dig("data", "me", "name")
  end

  test "rememberMe makes the cookie last 30 days" do
    gql(SIGN_IN, email: "ben@example.com", password: "password123", remember: true)
    expires = Time.httpdate(session_cookie_header[/expires=([^;]+)/i, 1])
    assert_in_delta 30.days.from_now, expires, 1.minute
  end

  test "signOut clears the cookie and ends the session" do
    gql(SIGN_IN, email: "ben@example.com", password: "password123")
    assert_difference -> { Session.count }, -1 do
      gql("mutation { signOut { success } }")
    end
    assert_match(/session_id=;/, session_cookie_header)
    assert_nil gql("{ me { name } }").dig("data", "me")
  end

  test "a wrong password returns a user error, not a cookie" do
    body = gql(SIGN_IN, email: "ben@example.com", password: "wrong")
    assert_nil body.dig("data", "signIn", "user")
    assert_equal "That email and password don't match.", body.dig("data", "signIn", "errors", 0, "message")
    assert_nil session_cookie_header
  end

  test "inactive users can't sign in" do
    body = gql(SIGN_IN, email: "ida@example.com", password: "password123")
    assert_nil body.dig("data", "signIn", "user")
  end

  test "signIn is RATE_LIMITED after 10 attempts" do
    10.times { gql(SIGN_IN, email: "ben@example.com", password: "wrong") }
    body = gql(SIGN_IN, email: "ben@example.com", password: "password123")
    assert_equal "RATE_LIMITED", body.dig("errors", 0, "extensions", "code")
  end

  test "a deactivated user's cookie stops working" do
    gql(SIGN_IN, email: "ben@example.com", password: "password123")
    users(:bartender).update!(active: false)
    assert_nil gql("{ me { name } }").dig("data", "me")
  end

  test "non-JSON requests are refused" do
    post "/graphql", params: { query: "{ me { name } }" }
    assert_response :unsupported_media_type
  end
end
