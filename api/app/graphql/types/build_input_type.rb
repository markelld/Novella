module Types
  class BuildInputType < Types::BaseInputObject
    graphql_name "BuildInput"

    argument :kind, Types::BuildKindEnum
    argument :label, String, required: false
    argument :yield_count, Integer, required: false
    argument :volume_oz, Float, required: false
    argument :style, Types::BuildStyleEnum, required: false
    argument :glass, String, required: false
    argument :ice, String, required: false
    argument :garnish, String, required: false
    argument :instructions, String, required: false
    argument :notes, String, required: false
    argument :lines, [ Types::BuildLineInputType ], required: false, default_value: []
  end
end
