module Mutations
  class CreateUser < BaseMutation
    argument :input, Types::CreateUserInputType

    field :user, Types::UserType

    def resolve(input:)
      user = User.new(input.to_h.merge(must_change_password: true))
      user.save ? { user: user, errors: [] } : { user: nil, errors: user_errors(user) }
    end
  end
end
