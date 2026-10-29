module Types
  class BuildKindEnum < Types::BaseEnum
    values_from Build.kinds.values
  end
end
