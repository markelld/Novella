class CountEntry < ApplicationRecord
  belongs_to :count, inverse_of: :entries
  belongs_to :inventory_item
  belongs_to :counted_by, class_name: "User", optional: true

  validates :quantity, numericality: { greater_than_or_equal_to: 0 }, allow_nil: true

  def counted? = !quantity.nil?
end
