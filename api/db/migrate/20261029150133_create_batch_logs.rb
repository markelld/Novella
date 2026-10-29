class CreateBatchLogs < ActiveRecord::Migration[8.1]
  def change
    create_table :batch_logs do |t|
      t.references :recipe, null: false, foreign_key: true
      t.references :build, foreign_key: { on_delete: :nullify }
      t.references :user, null: false, foreign_key: true
      t.string :label, comment: "The build's label when it was made, kept if the build is replaced"
      t.integer :cocktails
      t.decimal :multiplier, precision: 6, scale: 2
      t.text :note

      t.timestamps
    end
    add_index :batch_logs, [ :recipe_id, :created_at ]
  end
end
