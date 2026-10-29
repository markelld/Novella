module Mutations
  class ChangePassword < BaseMutation
    argument :current_password, String
    argument :new_password, String

    field :user, Types::UserType

    def resolve(current_password:, new_password:)
      user = current_user
      unless user.authenticate(current_password)
        return { user: nil, errors: user_error("Current password is incorrect.", field: "currentPassword") }
      end

      if user.update(password: new_password, must_change_password: false)
        # Sign out every other device; keep this one.
        user.sessions.where.not(id: context[:current_session]&.id).destroy_all
        { user: user, errors: [] }
      else
        { user: nil, errors: user_errors(user).map { it[:field] == "password" ? it.merge(field: "newPassword") : it } }
      end
    end
  end
end
