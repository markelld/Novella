module Types
  class BatchLogType < Types::BaseObject
    access :staff

    field :id, ID, null: false
    field :label, String, description: "The size that was made, e.g. \"Full batch\"."
    field :cocktails, Integer
    field :multiplier, Float
    field :note, String
    field :user, Types::UserType, null: false
    field :created_at, GraphQL::Types::ISO8601DateTime, null: false

    def multiplier = object.multiplier&.to_f
    def user = dataload_association(:user)
  end
end
