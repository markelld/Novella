module Types
  class QueryType < Types::BaseObject
    field :me, Types::UserType, description: "The signed-in user, or null when signed out."
    def me = current_user

    field :recipes, [ Types::RecipeType ], null: false do
      argument :kind, Types::RecipeKindEnum, required: false
      argument :section, Types::SectionEnum, required: false
      argument :search, String, required: false
      argument :include_retired, Boolean, required: false, default_value: false,
        description: "Staff only. Signed-out callers get UNAUTHENTICATED."
    end
    def recipes(kind: nil, section: nil, search: nil, include_retired: false)
      raise Errors::Unauthenticated if include_retired && !current_user

      scope = Recipe.visible_to(current_user, include_retired: include_retired).search(search)
      scope = scope.where(kind: kind) if kind
      scope = scope.where(section: section) if section
      scope.ordered
    end

    field :recipe, Types::RecipeType, description: "Null when missing, or retired and signed out." do
      argument :slug, String
    end
    def recipe(slug:) = Recipe.visible_to(current_user, include_retired: true).find_by(slug: slug)

    field :users, [ Types::UserType ], null: false, access: :manager
    def users = User.order(active: :desc, name: :asc)
  end
end
