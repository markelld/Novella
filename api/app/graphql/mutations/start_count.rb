module Mutations
  class StartCount < BaseMutation
    description "Starts a count for a location (null = full count), or resumes the open one."

    argument :location, String, required: false

    field :count, Types::CountType
    field :resumed, Boolean, null: false

    def resolve(location: nil)
      result = CountStarter.new(user: current_user, location: location).call
      { count: result.count, resumed: result.resumed, errors: result.error ? user_error(result.error) : [] }
    end
  end
end
