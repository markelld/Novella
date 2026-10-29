# 10 sign-in attempts per IP + email every 3 minutes. Lives here rather than in
# the controller's rate_limit because every GraphQL request shares one action.
module SignInRateLimit
  LIMIT = 10
  WINDOW = 3.minutes

  module_function

  # Records an attempt; returns true when the caller is over the limit.
  def exceeded?(ip:, email:)
    key = "sign_in_attempts:#{ip}:#{email.to_s.strip.downcase}"
    attempts = Rails.cache.increment(key, 1, expires_in: WINDOW)
    attempts.to_i > LIMIT
  end
end
