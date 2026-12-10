module Mutations
  # Throws away an open count and everything entered in it; in-stock numbers
  # are untouched. Submitted counts stay: they already changed the stock.
  class DiscardCount < BaseMutation
    description "Deletes an open count. Whoever started it, or a head bartender and up."

    argument :count_id, ID

    field :count_id, ID, description: "The deleted count's id."

    def resolve(count_id:)
      count = Count.find(count_id)
      count.with_lock do
        return { count_id: nil, errors: user_error("This count was already submitted, so it can't be deleted.") } unless count.open?
        raise Errors::Forbidden unless count.user_id == current_user.id || current_user.manager?

        count.destroy!
      end
      { count_id: count.id, errors: [] }
    end
  end
end
