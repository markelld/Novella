class User < ApplicationRecord
  has_secure_password
  has_many :sessions, dependent: :destroy
  has_many :counts, dependent: :restrict_with_error
  has_many :batch_logs, dependent: :restrict_with_error

  enum :role, { bartender: "bartender", manager: "manager" }, validate: true

  normalizes :email_address, with: ->(e) { e.strip.downcase }
  normalizes :name, with: ->(n) { n.strip }

  validates :name, presence: true
  validates :email_address, presence: true, uniqueness: true, format: { with: URI::MailTo::EMAIL_REGEXP }
  validates :password, length: { minimum: 8 }, allow_nil: true

  scope :active, -> { where(active: true) }

  # Deactivating a user ends every session they have open.
  after_update_commit -> { sessions.destroy_all }, if: -> { saved_change_to_active?(to: false) }

  def staff? = active?

  def initials = name.split.map { it[0] }.join.upcase
end
