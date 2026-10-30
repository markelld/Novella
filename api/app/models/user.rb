class User < ApplicationRecord
  has_secure_password
  has_many :sessions, dependent: :destroy
  has_many :counts, dependent: :restrict_with_error
  has_many :batch_logs, dependent: :restrict_with_error

  # Lowest to highest. Each role can do everything the roles below it can.
  ROLES = %w[bartender head_bartender beverage_director owner admin].freeze
  # Head bartender and up edit recipes and inventory and manage staff (`access: :manager`).
  MANAGER_ROLES = ROLES.drop(1).freeze

  enum :role, ROLES.index_with(&:itself), validate: true

  normalizes :email_address, with: ->(e) { e.strip.downcase }
  normalizes :name, with: ->(n) { n.strip }

  validates :name, presence: true
  validates :email_address, presence: true, uniqueness: true, format: { with: URI::MailTo::EMAIL_REGEXP }
  validates :password, length: { minimum: 8 }, allow_nil: true

  scope :active, -> { where(active: true) }

  # Deactivating a user ends every session they have open.
  after_update_commit -> { sessions.destroy_all }, if: -> { saved_change_to_active?(to: false) }

  def staff? = active?

  def manager? = role.in?(MANAGER_ROLES)

  def rank = ROLES.index(role)

  # Roles this user can give out: anything below their own. Owners and admins can
  # also add their own level. Admins are the only ones who can manage admins.
  def assignable_roles
    return [] unless manager?
    ROLES.select { |r| ROLES.index(r) < rank || (r == role && r.in?(%w[owner admin])) }
  end

  def can_manage?(other) = other != self && assignable_roles.include?(other.role)

  def initials = name.split.map { it[0] }.join.upcase
end
