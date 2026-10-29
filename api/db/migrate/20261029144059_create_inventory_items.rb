class CreateInventoryItems < ActiveRecord::Migration[8.1]
  def change
    create_table :inventory_items do |t|
      t.string :name, null: false
      t.string :category, null: false
      t.string :unit, null: false, default: "btl"
      t.decimal :par, precision: 8, scale: 2, null: false, default: 0
      t.decimal :on_hand, precision: 8, scale: 2, null: false, default: 0
      t.string :location
      t.string :vendor
      t.references :recipe, foreign_key: true
      t.boolean :archived, null: false, default: false

      t.timestamps
    end
    add_index :inventory_items, "lower(name)", unique: true, name: "index_inventory_items_on_lower_name"
    add_check_constraint :inventory_items,
      "category IN ('spirits', 'liqueurs', 'wine_beer', 'batches', 'preps', 'produce', 'supplies')",
      name: "inventory_items_category_check"
    add_check_constraint :inventory_items, "unit IN ('btl', 'L', 'case', 'ea')", name: "inventory_items_unit_check"
  end
end
