module Types
  class CreateUserInputType < Types::BaseInputObject
    graphql_name "CreateUserInput"

    argument :name, String
    argument :email_address, String
    argument :password, String, description: "Temporary. They set their own on first sign-in."
    argument :role, Types::RoleEnum, required: false, default_value: "bartender"
  end
end
