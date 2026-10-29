module Types
  class UserType < Types::BaseObject
    access :staff

    field :id, ID, null: false
    field :name, String, null: false
    field :email_address, String, null: false
    field :role, Types::RoleEnum, null: false
    field :active, Boolean, null: false
    field :must_change_password, Boolean, null: false
    field :initials, String, null: false
  end
end
