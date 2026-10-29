class CreateRecipes < ActiveRecord::Migration[8.1]
  def change
    create_table :recipes do |t|
      t.string :name, null: false
      t.string :slug, null: false
      t.string :kind, null: false
      t.string :section
      t.string :status, null: false, default: "active"
      t.string :base_spirit
      t.text :description
      t.integer :price_cents
      t.decimal :volume_oz, precision: 6, scale: 2
      t.string :shelf_life
      t.integer :position, null: false, default: 0
      t.references :updated_by, foreign_key: { to_table: :users }

      t.timestamps
    end
    add_index :recipes, :slug, unique: true
    add_check_constraint :recipes, "kind IN ('cocktail', 'batch', 'prep')", name: "recipes_kind_check"
    add_check_constraint :recipes, "section IN ('rotating', 'classics', 'carbonated', 'call')", name: "recipes_section_check"
    add_check_constraint :recipes, "status IN ('active', 'in_development', 'needs_spec', 'retired')", name: "recipes_status_check"
  end
end
