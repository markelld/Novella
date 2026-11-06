# 3 reset emails per address every hour, so nobody can flood someone's inbox.
module PasswordResetRateLimit
  LIMIT = 3
  WINDOW = 1.hour

  module_function

  # Records a request; returns true when the address is over the limit.
  def exceeded?(email:)
    key = "password_reset_requests:#{email.to_s.strip.downcase}"
    requests = Rails.cache.increment(key, 1, expires_in: WINDOW)
    requests.to_i > LIMIT
  end
end
