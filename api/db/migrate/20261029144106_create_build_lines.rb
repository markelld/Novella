class CreateBuildLines < ActiveRecord::Migration[8.1]
  def change
    create_table :build_lines do |t|
      t.references :build, null: false, foreign_key: true
      t.integer :position, null: false, default: 0
      t.decimal :quantity, precision: 10, scale: 3
      t.boolean :heavy, null: false, default: false
      t.string :unit
      t.string :ingredient, null: false
      t.string :note
      t.references :linked_recipe, foreign_key: { to_table: :recipes }
      t.references :inventory_item, foreign_key: { on_delete: :nullify }

      t.timestamps
    end
    add_check_constraint :build_lines, "unit IN ('oz', 'ml', 'L', 'tsp', 'BS', 'dash', 'drops', 'sprays')", name: "build_lines_unit_check"
  end
end
