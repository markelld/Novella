module Types
  class UpdateUserInputType < Types::BaseInputObject
    graphql_name "UpdateUserInput"

    argument :name, String, required: false
    argument :role, Types::RoleEnum, required: false
    argument :active, Boolean, required: false, description: "false ends every session they have."
  end
end
