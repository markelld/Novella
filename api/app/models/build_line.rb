class BuildLine < ApplicationRecord
  UNITS = %w[oz ml L tsp BS dash drops sprays].freeze

  belongs_to :build, inverse_of: :lines
  belongs_to :linked_recipe, class_name: "Recipe", optional: true, inverse_of: :linking_lines
  belongs_to :inventory_item, optional: true

  validates :ingredient, presence: true
  validates :unit, inclusion: { in: UNITS }, allow_nil: true
  validates :quantity, numericality: { greater_than_or_equal_to: 0 }, allow_nil: true
end
