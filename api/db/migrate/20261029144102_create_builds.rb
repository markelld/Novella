class CreateBuilds < ActiveRecord::Migration[8.1]
  def change
    create_table :builds do |t|
      t.references :recipe, null: false, foreign_key: true
      t.string :kind, null: false
      t.string :label
      t.integer :yield_count
      t.string :style
      t.string :glass
      t.string :ice
      t.string :garnish
      t.text :instructions
      t.text :notes
      t.integer :position, null: false, default: 0

      t.timestamps
    end
    add_check_constraint :builds, "kind IN ('service', 'full', 'draft', 'batch')", name: "builds_kind_check"
    add_check_constraint :builds, "style IN ('shaken', 'stirred', 'built', 'freezer_door', 'draft')", name: "builds_style_check"
  end
end
