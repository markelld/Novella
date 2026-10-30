module Mutations
  class CreateUser < BaseMutation
    argument :input, Types::CreateUserInputType

    field :user, Types::UserType

    def resolve(input:)
      attrs = input.to_h
      unless attrs[:role].in?(current_user.assignable_roles)
        return { user: nil, errors: user_error("You can't add someone as #{attrs[:role].humanize.downcase}.", field: "role") }
      end

      user = User.new(attrs.merge(must_change_password: true))
      user.save ? { user: user, errors: [] } : { user: nil, errors: user_errors(user) }
    end
  end
end
