module Types
  class RoleEnum < Types::BaseEnum
    values_from User.roles.values
  end
end
