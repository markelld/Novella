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
    field :assignable_roles, [ Types::RoleEnum ], null: false,
      description: "Roles this person can give out when adding or changing staff, lowest first."
    field :manageable, Boolean, null: false,
      description: "Whether the signed-in user can change this person's role or deactivate them."
    field :adds_photos, Boolean, null: false, method: :adds_photos?,
      description: "Whether this person can add, replace and remove recipe reference photos."

    def manageable = context[:current_user].can_manage?(object)
  end
end
