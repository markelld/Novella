module Types
  class RecipeType < Types::BaseObject
    field :id, ID, null: false
    field :slug, String, null: false
    field :name, String, null: false
    field :kind, Types::RecipeKindEnum, null: false
    field :section, Types::SectionEnum
    field :status, Types::RecipeStatusEnum, null: false
    field :base_spirit, String
    field :description, String, description: "The menu line."
    field :price_cents, Integer
    field :volume_oz, Float
    field :shelf_life, String
    field :builds, [ Types::BuildType ], null: false
    field :used_in, [ Types::RecipeType ], null: false, description: "Recipes whose lines pour from this one."
    field :linked_recipes, [ Types::RecipeType ], null: false, description: "Batches & preps this recipe's lines pour from."

    field :inventory_items, [ Types::InventoryItemType ], null: false, access: :staff,
      description: "Pulls from inventory."
    field :inventory_item, Types::InventoryItemType, access: :staff,
      description: "For batches & preps: the stocked item (par, on hand)."
    field :batch_logs, [ Types::BatchLogType ], null: false, access: :staff do
      argument :limit, Integer, required: false, default_value: 10
    end
    field :updated_at, GraphQL::Types::ISO8601DateTime, null: false, access: :staff
    field :updated_by, Types::UserType, access: :staff

    def volume_oz = object.volume_oz&.to_f&.round(2)
    def builds = dataload_association(:builds)
    def used_in = dataload(Sources::RecipeLinks, :used_in, current_user.present?, object.id)
    def linked_recipes = dataload(Sources::RecipeLinks, :linked, current_user.present?, object.id)
    def inventory_items = dataload(Sources::PullsFromInventory, object.id)
    def inventory_item = dataload_association(:inventory_item)
    def updated_by = dataload_association(:updated_by)
    def batch_logs(limit:) = object.batch_logs.limit(limit.clamp(1, 50))
  end
end
