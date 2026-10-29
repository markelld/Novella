module Types
  # Every field can declare `access: :staff` or `access: :manager`. A failed
  # check calls NovelaSchema.unauthorized_field, which raises a coded error.
  class BaseField < GraphQL::Schema::Field
    argument_class Types::BaseArgument

    attr_reader :access

    def initialize(*args, access: nil, **kwargs, &block)
      @access = access
      super(*args, **kwargs, &block)
    end

    def authorized?(object, args, context)
      super && Access.allowed?(@access, context[:current_user])
    end
  end
end
