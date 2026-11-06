module Mutations
  class ResetPassword < BaseMutation
    argument :token, String
    argument :new_password, String

    field :success, Boolean, null: false

    def resolve(token:, new_password:)
      user = User.find_by_password_reset_token(token)
      unless user&.active?
        return { success: false, errors: user_error("This link has expired or was already used.", field: "token") }
      end

      if user.choose_password(new_password)
        user.sessions.destroy_all # Whoever might have been signed in is signed out everywhere.
        { success: true, errors: [] }
      else
        { success: false, errors: user_errors(user).map { it[:field] == "password" ? it.merge(field: "newPassword") : it } }
      end
    end
  end
end
