module Types
  class QueryType < Types::BaseObject
    field :me, Types::UserType, description: "The signed-in user, or null when signed out."
    def me = current_user

    field :users, [ Types::UserType ], null: false, access: :manager
    def users = User.order(active: :desc, name: :asc)
  end
end
