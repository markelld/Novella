class PasswordMailer < ApplicationMailer
  def reset(user)
    @user = user
    web_url = Rails.configuration.x.web_url.presence or raise "Set WEB_URL so emails can link to the web app"
    @url = "#{web_url}/reset-password?#{{ token: user.password_reset_token }.to_query}"
    mail to: user.email_address, subject: "Reset your Bar Novela password"
  end
end
