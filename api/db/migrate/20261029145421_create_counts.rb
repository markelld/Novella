class CreateCounts < ActiveRecord::Migration[8.1]
  def change
    create_table :counts do |t|
      t.references :user, null: false, foreign_key: true
      t.string :location, comment: "null = full count"
      t.string :status, null: false, default: "open"
      t.datetime :submitted_at

      t.timestamps
    end
    add_index :counts, :status
    add_check_constraint :counts, "status IN ('open', 'submitted')", name: "counts_status_check"
  end
end
