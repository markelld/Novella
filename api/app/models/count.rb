class Count < ApplicationRecord
  enum :status, { open: "open", submitted: "submitted" }, validate: true

  belongs_to :user
  has_many :entries, -> { order(:position, :id) }, class_name: "CountEntry", dependent: :destroy, inverse_of: :count

  scope :full, -> { where(location: nil) }

  def full? = location.nil?
  def label = location || "Full count"
end
