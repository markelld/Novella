module Types
  class MutationType < Types::BaseObject
    field :sign_in, mutation: Mutations::SignIn
    field :sign_out, mutation: Mutations::SignOut
    field :change_password, mutation: Mutations::ChangePassword, access: :staff
  end
end
