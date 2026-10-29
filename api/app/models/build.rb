class Build < ApplicationRecord
  enum :kind, { service: "service", full: "full", draft: "draft", batch: "batch" }, validate: true, prefix: true
  enum :style, { shaken: "shaken", stirred: "stirred", built: "built", freezer_door: "freezer_door", draft: "draft" },
    validate: { allow_nil: true }, prefix: true

  belongs_to :recipe, inverse_of: :builds, touch: true
  has_many :lines, -> { order(:position, :id) }, class_name: "BuildLine", dependent: :destroy, inverse_of: :build

  accepts_nested_attributes_for :lines, allow_destroy: true

  validates :yield_count, numericality: { only_integer: true, greater_than: 0 }, allow_nil: true
end
