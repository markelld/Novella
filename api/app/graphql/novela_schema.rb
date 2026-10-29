class NovelaSchema < GraphQL::Schema
  query Types::QueryType
  mutation Types::MutationType

  use GraphQL::Dataloader

  max_depth 12
  max_complexity 300

  # graphql-ruby returns null for unauthorized objects and fields by default.
  # Raise instead so clients get UNAUTHENTICATED / FORBIDDEN.
  def self.unauthorized_object(error)
    raise Access.error_for(error.context)
  end

  def self.unauthorized_field(error)
    raise Access.error_for(error.context)
  end

  rescue_from(ActiveRecord::RecordNotFound) { raise Errors::NotFound }
end
