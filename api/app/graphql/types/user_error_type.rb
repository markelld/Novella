module Types
  class UserErrorType < Types::BaseObject
    description "A validation problem. `field` is the camelCased input name, or null for the whole form."
    field :field, String
    field :message, String, null: false
  end
end
