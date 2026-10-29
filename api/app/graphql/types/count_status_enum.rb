module Types
  class CountStatusEnum < Types::BaseEnum
    values_from Count.statuses.values
  end
end
