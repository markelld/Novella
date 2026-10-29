module Mutations
  class SaveCountEntries < BaseMutation
    argument :count_id, ID
    argument :entries, [ Types::CountEntryInputType ]

    field :entries, [ Types::CountEntryType ], null: false

    def resolve(count_id:, entries:)
      count = Count.find(count_id)
      return { entries: [], errors: user_error("This count was already submitted.") } unless count.open?

      by_id = count.entries.where(id: entries.map(&:count_entry_id)).index_by { it.id.to_s }
      saved = CountEntry.transaction do
        entries.filter_map do |input|
          entry = by_id[input.count_entry_id.to_s]
          next unless entry

          entry.update!(quantity: input.quantity, counted_by: input.quantity.nil? ? nil : current_user)
          entry
        end
      end
      { entries: saved, errors: [] }
    rescue ActiveRecord::RecordInvalid => e
      { entries: [], errors: user_errors(e.record) }
    end
  end
end
