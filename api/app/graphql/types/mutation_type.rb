module Types
  class MutationType < Types::BaseObject
    field :sign_in, mutation: Mutations::SignIn
    field :sign_out, mutation: Mutations::SignOut
    field :change_password, mutation: Mutations::ChangePassword, access: :staff

    field :create_inventory_item, mutation: Mutations::CreateInventoryItem, access: :manager
    field :update_inventory_item, mutation: Mutations::UpdateInventoryItem, access: :manager
    field :archive_inventory_item, mutation: Mutations::ArchiveInventoryItem, access: :manager
  end
end
