module Mutations
  class SubmitCount < BaseMutation
    description "Writes every counted quantity to on hand in one transaction. Uncounted items are left alone."

    argument :count_id, ID

    field :count, Types::CountType

    def resolve(count_id:)
      count = Count.find(count_id)
      count.with_lock do
        return { count: nil, errors: user_error("This count was already submitted.") } unless count.open?

        count.entries.includes(:inventory_item).select(&:counted?).each do |entry|
          entry.inventory_item.update!(on_hand: entry.quantity)
        end
        count.update!(status: "submitted", submitted_at: Time.current)
      end
      { count: count, errors: [] }
    end
  end
end
