module Types
  class OrderSheetVendorType < Types::BaseObject
    access :staff

    field :vendor, String, null: false
    field :lines, [ Types::OrderSheetLineType ], null: false

    def vendor = object[:vendor]
    def lines = object[:items]
  end
end
