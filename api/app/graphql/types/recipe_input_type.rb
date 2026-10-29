module Types
  class RecipeInputType < Types::BaseInputObject
    graphql_name "RecipeInput"

    argument :name, String
    argument :slug, String, required: false, description: "Generated from the name when blank."
    argument :kind, Types::RecipeKindEnum
    argument :section, Types::SectionEnum, required: false
    argument :status, Types::RecipeStatusEnum, required: false, default_value: "active"
    argument :base_spirit, String, required: false
    argument :description, String, required: false
    argument :price_cents, Integer, required: false
    argument :on_menu, Boolean, required: false, default_value: false
    argument :shelf_life, String, required: false
    argument :builds, [ Types::BuildInputType ], required: false, default_value: [],
      description: "Replaces every build on update."
  end
end
