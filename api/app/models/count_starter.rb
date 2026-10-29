# Starts a count, or resumes the open one for that location.
#
# Only one open count per location at a time. A full count covers every
# location, so it can't start while any count is open, and no location count
# can start while a full count is open.
class CountStarter
  Result = Data.define(:count, :resumed, :error)

  # Serializes starts across processes so two bartenders can't both open one.
  LOCK_KEY = 0x4e4f56 # "NOV"

  def initialize(user:, location:)
    @user = user
    @location = location.presence
  end

  def call
    Count.transaction do
      Count.connection.execute("SELECT pg_advisory_xact_lock(#{LOCK_KEY})")
      open = Count.open.includes(:user)

      if (existing = open.find_by(location: @location))
        next Result.new(count: existing, resumed: true, error: nil)
      end

      blocker = @location ? open.full.first : open.first
      next Result.new(count: nil, resumed: false, error: blocked_message(blocker)) if blocker

      items = InventoryItem.current.order(:location, :name)
      items = items.where(location: @location) if @location
      next Result.new(count: nil, resumed: false, error: "No items at #{@location}.") if items.none?

      count = Count.create!(user: @user, location: @location)
      CountEntry.insert_all!(items.each_with_index.map do |item, index|
        { count_id: count.id, inventory_item_id: item.id, previous: item.on_hand, position: index }
      end)
      Result.new(count: count, resumed: false, error: nil)
    end
  end

  private
    def blocked_message(blocker)
      "#{blocker.full? ? 'A full count' : "A #{blocker.location} count"} is open (started by #{blocker.user.name}). " \
        "Finish or submit it first."
    end
end
