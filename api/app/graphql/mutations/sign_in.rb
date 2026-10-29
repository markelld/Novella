module Mutations
  class SignIn < BaseMutation
    argument :email_address, String
    argument :password, String
    argument :remember_me, Boolean, required: false, default_value: false

    field :user, Types::UserType

    def resolve(email_address:, password:, remember_me:)
      request = context[:request]
      raise Errors::RateLimited if SignInRateLimit.exceeded?(ip: request&.remote_ip, email: email_address)

      user = User.authenticate_by(email_address: email_address, password: password)
      user = nil unless user&.active?
      return { user: nil, errors: user_error("That email and password don't match.") } unless user

      session = Session.start_for(user, remember: remember_me, ip_address: request&.remote_ip, user_agent: request&.user_agent)
      SessionCookie.write(context[:cookies], session, remember: remember_me)
      context[:current_session] = session
      context[:current_user] = user
      { user: user, errors: [] }
    end
  end
end
