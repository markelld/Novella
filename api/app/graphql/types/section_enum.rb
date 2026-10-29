module Types
  class SectionEnum < Types::BaseEnum
    values_from Recipe.sections.values
  end
end
