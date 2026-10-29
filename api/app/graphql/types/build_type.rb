module Types
  class BuildType < Types::BaseObject
    field :id, ID, null: false
    field :kind, Types::BuildKindEnum, null: false
    field :label, String
    field :yield_count, Integer, description: "Cocktails per batch."
    field :style, Types::BuildStyleEnum
    field :glass, String
    field :ice, String
    field :garnish, String
    field :instructions, String
    field :notes, String
    field :lines, [ Types::BuildLineType ], null: false

    def lines = dataload_association(:lines)
  end
end
