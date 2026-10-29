module Mutations
  class UpdateUser < BaseMutation
    argument :id, ID
    argument :input, Types::UpdateUserInputType

    field :user, Types::UserType

    def resolve(id:, input:)
      user = User.find(id)
      attrs = input.to_h

      if user == current_user
        return { user: nil, errors: user_error("You can't change your own role.", field: "role") } if attrs[:role] && attrs[:role] != user.role
        return { user: nil, errors: user_error("You can't deactivate yourself.", field: "active") } if attrs[:active] == false
      end

      user.update(attrs) ? { user: user, errors: [] } : { user: nil, errors: user_errors(user) }
    end
  end
end
