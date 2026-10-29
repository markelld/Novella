module Types
  class BaseObject < GraphQL::Schema::Object
    field_class Types::BaseField

    # Type-level access: `access :staff` hides every object of this type from
    # signed-out visitors, wherever it appears in the graph.
    def self.access(level = nil)
      @access = level if level
      @access || (superclass.respond_to?(:access) ? superclass.access : nil)
    end

    def self.authorized?(object, context)
      super && Access.allowed?(access, context[:current_user])
    end

    def current_user = context[:current_user]
  end
end
