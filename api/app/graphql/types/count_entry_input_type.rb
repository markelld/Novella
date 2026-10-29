module Types
  class CountEntryInputType < Types::BaseInputObject
    graphql_name "CountEntryInput"

    argument :count_entry_id, ID
    argument :quantity, Float, required: false, description: "Null clears the entry back to uncounted."
  end
end
