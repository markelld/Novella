module Types
  class InventorySummaryType < Types::BaseObject
    access :staff

    field :below_par_count, Integer, null: false
    field :last_count, Types::CountType, description: "The most recent submitted full count."
    field :open_counts_count, Integer, null: false

    def below_par_count = InventoryItem.below_par.count
    def last_count = Count.submitted.full.order(submitted_at: :desc).first
    def open_counts_count = Count.open.count
  end
end
