module Types
  class BuildStyleEnum < Types::BaseEnum
    values_from Build.styles.values
  end
end
