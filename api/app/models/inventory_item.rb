class InventoryItem < ApplicationRecord
  enum :category, {
    spirits: "spirits", liqueurs: "liqueurs", wine_beer: "wine_beer", batches: "batches",
    preps: "preps", produce: "produce", supplies: "supplies"
  }, validate: true
  enum :unit, { btl: "btl", L: "L", case: "case", ea: "ea" }, validate: true, prefix: true

  belongs_to :recipe, optional: true
  has_many :build_lines, dependent: :nullify
  has_many :count_entries, dependent: :destroy

  normalizes :name, :location, :vendor, with: ->(v) { v.strip.presence }

  validates :name, presence: true, uniqueness: { case_sensitive: false }
  validates :par, :on_hand, numericality: { greater_than_or_equal_to: 0 }

  scope :current, -> { where(archived: false) }
  scope :below_par, -> { current.where("on_hand < par") }

  def below_par? = !archived? && on_hand < par

  # Whole units to order for bottles, cases and each; litres to the half.
  def suggested_order
    shortfall = par - on_hand
    return 0 if shortfall <= 0

    unit_L? ? (shortfall * 2).ceil / 2.0 : shortfall.ceil
  end

  def self.locations = current.where.not(location: nil).distinct.order(:location).pluck(:location)
end
