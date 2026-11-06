module Mutations
  class RequestPasswordReset < BaseMutation
    argument :email_address, String

    field :success, Boolean, null: false

    # Answers the same either way, so this can't be used to find out who works here.
    def resolve(email_address:)
      user = User.active.find_by(email_address: email_address)
      PasswordMailer.reset(user).deliver_later if user && !PasswordResetRateLimit.exceeded?(email: email_address)
      { success: true, errors: [] }
    end
  end
end
