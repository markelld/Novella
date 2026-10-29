class BatchLog < ApplicationRecord
  belongs_to :recipe
  belongs_to :build, optional: true
  belongs_to :user

  validates :cocktails, numericality: { only_integer: true, greater_than: 0 }, allow_nil: true
  validates :multiplier, numericality: { greater_than: 0 }, allow_nil: true
end
