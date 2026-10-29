module Types
  class BuildType < Types::BaseObject
    field :id, ID, null: false
    field :kind, Types::BuildKindEnum, null: false
    field :label, String
    field :yield_count, Integer, description: "Cocktails per batch."
    field :volume_oz, Float, description: "Approximate pour for one drink."
    field :style, Types::BuildStyleEnum
    field :glass, String
    field :ice, String
    field :garnish, String
    field :instructions, String
    field :notes, String
    field :lines, [ Types::BuildLineType ], null: false

    def volume_oz = object.volume_oz&.to_f&.round(2)
    def lines = dataload_association(:lines)
  end
end
