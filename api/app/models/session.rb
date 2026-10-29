class Session < ApplicationRecord
  REMEMBER_FOR = 30.days
  # A "not remembered" session still needs a server-side cap: browsers that
  # restore tabs can keep session cookies alive indefinitely.
  BROWSER_SESSION_FOR = 16.hours

  belongs_to :user

  scope :live, -> { where(expires_at: Time.current..) }

  def self.start_for(user, remember:, ip_address: nil, user_agent: nil)
    user.sessions.create!(
      ip_address: ip_address,
      user_agent: user_agent,
      expires_at: (remember ? REMEMBER_FOR : BROWSER_SESSION_FOR).from_now
    )
  end
end
