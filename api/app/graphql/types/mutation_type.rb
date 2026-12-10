module Types
  class MutationType < Types::BaseObject
    field :sign_in, mutation: Mutations::SignIn
    field :sign_out, mutation: Mutations::SignOut
    field :change_password, mutation: Mutations::ChangePassword, access: :staff
    field :request_password_reset, mutation: Mutations::RequestPasswordReset
    field :reset_password, mutation: Mutations::ResetPassword

    field :create_inventory_item, mutation: Mutations::CreateInventoryItem, access: :manager
    field :update_inventory_item, mutation: Mutations::UpdateInventoryItem, access: :manager
    field :archive_inventory_item, mutation: Mutations::ArchiveInventoryItem, access: :manager

    field :start_count, mutation: Mutations::StartCount, access: :staff
    field :save_count_entries, mutation: Mutations::SaveCountEntries, access: :staff
    field :submit_count, mutation: Mutations::SubmitCount, access: :staff
    field :discard_count, mutation: Mutations::DiscardCount, access: :staff

    field :log_batch, mutation: Mutations::LogBatch, access: :staff
    field :create_recipe, mutation: Mutations::CreateRecipe, access: :manager
    field :update_recipe, mutation: Mutations::UpdateRecipe, access: :manager
    field :retire_recipe, mutation: Mutations::RetireRecipe, access: :manager
    field :set_recipe_photo, mutation: Mutations::SetRecipePhoto, access: :photos

    field :create_user, mutation: Mutations::CreateUser, access: :manager
    field :update_user, mutation: Mutations::UpdateUser, access: :manager
  end
end
