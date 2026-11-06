require "test_helper"

class PasswordResetTest < ActiveSupport::TestCase
  include ActionMailer::TestHelper

  REQUEST = "mutation($email: String!) { requestPasswordReset(emailAddress: $email) { success } }"
  RESET = "mutation($token: String!, $password: String!) { resetPassword(token: $token, newPassword: $password) { success errors { field message } } }"

  setup { Rails.cache.clear }

  def request_reset(email) = execute(REQUEST, variables: { email: email }).dig("data", "requestPasswordReset", "success")
  def reset(token, password) = execute(RESET, variables: { token: token, password: password }).dig("data", "resetPassword")

  test "emails a link to the web app that lets you choose a new password" do
    ben = users(:bartender)
    assert request_reset(" BEN@example.com ")
    perform_enqueued_jobs
    mail = ActionMailer::Base.deliveries.last
    assert_equal [ "ben@example.com" ], mail.to
    token = mail.text_part.body.to_s[%r{http://localhost:5173/reset-password\?token=(\S+)}, 1]
    assert token, mail.text_part.body.to_s

    assert reset(CGI.unescape(token), "brand-new-password")["success"]
    assert ben.reload.authenticate("brand-new-password")
  end

  test "answers the same for unknown and deactivated emails, and sends nothing" do
    assert_no_enqueued_emails do
      assert request_reset("nobody@example.com")
      assert request_reset(users(:inactive).email_address)
    end
  end

  test "stops sending after 3 requests for an address" do
    assert_enqueued_emails 3 do
      4.times { assert request_reset("ben@example.com") }
    end
  end

  test "resetting ends every session and clears a temporary password" do
    ben = users(:bartender)
    ben.update!(must_change_password: true)
    Session.start_for(ben, remember: true)
    assert reset(ben.password_reset_token, "brand-new-password")["success"]
    assert_empty ben.sessions.reload
    refute ben.reload.must_change_password?
  end

  test "a link works only once" do
    ben = users(:bartender)
    token = ben.password_reset_token
    assert reset(token, "brand-new-password")["success"]
    result = reset(token, "another-password")
    assert_equal "token", result.dig("errors", 0, "field")
    assert ben.reload.authenticate("brand-new-password")
  end

  test "a link expires after 30 minutes" do
    token = users(:bartender).password_reset_token
    travel 31.minutes do
      assert_equal "token", reset(token, "brand-new-password").dig("errors", 0, "field")
    end
  end

  test "garbage tokens and deactivated people are refused" do
    assert_equal "token", reset("nonsense", "brand-new-password").dig("errors", 0, "field")
    assert_equal "token", reset(users(:inactive).password_reset_token, "brand-new-password").dig("errors", 0, "field")
  end

  test "weak or blank passwords come back as field errors and leave the old one" do
    ben = users(:bartender)
    [ "short", "" ].each do |password|
      assert_equal "newPassword", reset(ben.password_reset_token, password).dig("errors", 0, "field")
    end
    assert ben.reload.authenticate("password123")
  end
end
