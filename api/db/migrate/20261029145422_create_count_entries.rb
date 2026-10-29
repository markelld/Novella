class CreateCountEntries < ActiveRecord::Migration[8.1]
  def change
    create_table :count_entries do |t|
      t.references :count, null: false, foreign_key: true
      t.references :inventory_item, null: false, foreign_key: true
      t.decimal :previous, precision: 8, scale: 2, comment: "on_hand when the count started"
      t.decimal :quantity, precision: 8, scale: 2, comment: "null until counted"
      t.references :counted_by, foreign_key: { to_table: :users }
      t.integer :position, null: false, default: 0

      t.timestamps
    end
    add_index :count_entries, [ :count_id, :inventory_item_id ], unique: true
  end
end
