class Recipe < ApplicationRecord
  enum :kind, { cocktail: "cocktail", batch: "batch", prep: "prep" }, validate: true
  enum :section, { rotating: "rotating", classics: "classics", carbonated: "carbonated", call: "call" },
    validate: { allow_nil: true }, prefix: true
  enum :status, { active: "active", in_development: "in_development", needs_spec: "needs_spec", retired: "retired" },
    validate: true

  belongs_to :updated_by, class_name: "User", optional: true
  has_many :builds, -> { order(:position, :id) }, dependent: :destroy, inverse_of: :recipe
  has_many :lines, through: :builds
  has_many :linking_lines, class_name: "BuildLine", foreign_key: :linked_recipe_id, dependent: :nullify, inverse_of: :linked_recipe
  has_one :inventory_item, -> { where(archived: false) }, inverse_of: :recipe
  has_many :stocked_items, class_name: "InventoryItem", dependent: :nullify
  has_many :batch_logs, -> { order(created_at: :desc) }, dependent: :destroy
  has_one_attached :photo

  accepts_nested_attributes_for :builds, allow_destroy: true

  normalizes :slug, with: ->(s) { s.strip.downcase }
  normalizes :name, with: ->(n) { n.strip }

  validates :name, presence: true
  validates :slug, presence: true, uniqueness: true, format: { with: /\A[a-z0-9]+(?:-[a-z0-9]+)*\z/ }

  before_validation -> { self.slug = name.to_s.parameterize if slug.blank? }

  scope :ordered, -> { order(:position, :name) }

  # What the Book shows by default: a cocktail's service build, otherwise its
  # first (call classics have only one; batches and preps show their first size).
  def default_build
    builds.find(&:kind_service?) || builds.first
  end

  def self.visible_to(user, include_retired: false)
    include_retired && user ? all : where.not(status: "retired")
  end

  # Matches name, base spirit, menu description and any build line's ingredient.
  def self.search(term)
    return all if term.blank?

    pattern = "%#{sanitize_sql_like(term.strip)}%"
    ingredient_matches = BuildLine.joins(:build).where("build_lines.ingredient ILIKE ?", pattern).select("builds.recipe_id")
    where("recipes.name ILIKE :p OR recipes.base_spirit ILIKE :p OR recipes.description ILIKE :p", p: pattern)
      .or(where(id: ingredient_matches))
  end
end
