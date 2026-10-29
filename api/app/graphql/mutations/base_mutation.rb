module Mutations
  # Payloads carry `errors: [UserError!]!` for validation problems; only auth
  # and unexpected failures become top-level GraphQL errors.
  class BaseMutation < GraphQL::Schema::Mutation
    argument_class Types::BaseArgument
    field_class Types::BaseField
    object_class Types::BaseObject

    field :errors, [ Types::UserErrorType ], null: false

    private
      def current_user = context[:current_user]

      def user_errors(record)
        record.errors.map do |error|
          { field: error.attribute == :base ? nil : error.attribute.to_s.camelize(:lower), message: error.full_message }
        end
      end

      def user_error(message, field: nil) = [ { field: field, message: message } ]
  end
end
