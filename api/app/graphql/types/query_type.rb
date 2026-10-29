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

    field :inventory_items, [ Types::InventoryItemType ], null: false, access: :staff do
      argument :category, Types::InventoryCategoryEnum, required: false
      argument :search, String, required: false
    end
    def inventory_items(category: nil, search: nil)
      scope = InventoryItem.current.order(:name)
      scope = scope.where(category: category) if category
      if search.present?
        pattern = "%#{InventoryItem.sanitize_sql_like(search.strip)}%"
        scope = scope.where("name ILIKE :p OR location ILIKE :p OR vendor ILIKE :p", p: pattern)
      end
      scope
    end

    field :inventory_summary, Types::InventorySummaryType, null: false, access: :staff
    def inventory_summary = :summary

    field :order_sheet, [ Types::OrderSheetVendorType ], null: false, access: :staff,
      description: "Below-par items grouped by vendor, with a suggested order."
    def order_sheet
      InventoryItem.below_par.order(:name).group_by { it.vendor || "No vendor" }
        .sort_by { |vendor, _| [ vendor == "No vendor" ? 1 : 0, vendor ] }
        .map { |vendor, items| { vendor: vendor, items: items } }
    end

    field :count_locations, [ String ], null: false, access: :staff, description: "Locations used by current items."
    def count_locations = InventoryItem.locations

    field :counts, [ Types::CountType ], null: false, access: :staff do
      argument :status, Types::CountStatusEnum, required: false
    end
    def counts(status: nil)
      scope = Count.order(created_at: :desc).limit(50)
      status ? scope.where(status: status) : scope
    end

    field :count, Types::CountType, access: :staff do
      argument :id, ID
    end
    def count(id:) = Count.find_by(id: id)

    field :users, [ Types::UserType ], null: false, access: :manager
    def users = User.order(active: :desc, name: :asc)
  end
end
