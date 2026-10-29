module Types
  class CountType < Types::BaseObject
    access :staff

    field :id, ID, null: false
    field :location, String, description: "Null for a full count."
    field :label, String, null: false
    field :status, Types::CountStatusEnum, null: false
    field :user, Types::UserType, null: false, description: "Who started it."
    field :created_at, GraphQL::Types::ISO8601DateTime, null: false
    field :submitted_at, GraphQL::Types::ISO8601DateTime
    field :entries, [ Types::CountEntryType ], null: false
    field :counted_count, Integer, null: false
    field :total_count, Integer, null: false

    def user = dataload_association(:user)
    def entries = dataload_association(:entries)
    def counted_count = entries.count(&:counted?)
    def total_count = entries.size
  end
end
