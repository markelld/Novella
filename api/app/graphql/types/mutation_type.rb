module Types
  class MutationType < Types::BaseObject
    field :sign_in, mutation: Mutations::SignIn
    field :sign_out, mutation: Mutations::SignOut
    field :change_password, mutation: Mutations::ChangePassword, access: :staff

    field :create_inventory_item, mutation: Mutations::CreateInventoryItem, access: :manager
    field :update_inventory_item, mutation: Mutations::UpdateInventoryItem, access: :manager
    field :archive_inventory_item, mutation: Mutations::ArchiveInventoryItem, access: :manager

    field :start_count, mutation: Mutations::StartCount, access: :staff
    field :save_count_entries, mutation: Mutations::SaveCountEntries, access: :staff
    field :submit_count, mutation: Mutations::SubmitCount, access: :staff
  end
end
