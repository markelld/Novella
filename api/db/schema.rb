# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_10_29_212030) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"

  create_table "batch_logs", force: :cascade do |t|
    t.bigint "recipe_id", null: false
    t.bigint "build_id"
    t.bigint "user_id", null: false
    t.string "label", comment: "The build's label when it was made, kept if the build is replaced"
    t.integer "cocktails"
    t.decimal "multiplier", precision: 6, scale: 2
    t.text "note"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["build_id"], name: "index_batch_logs_on_build_id"
    t.index ["recipe_id", "created_at"], name: "index_batch_logs_on_recipe_id_and_created_at"
    t.index ["recipe_id"], name: "index_batch_logs_on_recipe_id"
    t.index ["user_id"], name: "index_batch_logs_on_user_id"
  end

  create_table "build_lines", force: :cascade do |t|
    t.bigint "build_id", null: false
    t.integer "position", default: 0, null: false
    t.decimal "quantity", precision: 10, scale: 3
    t.boolean "heavy", default: false, null: false
    t.string "unit"
    t.string "ingredient", null: false
    t.string "note"
    t.bigint "linked_recipe_id"
    t.bigint "inventory_item_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["build_id"], name: "index_build_lines_on_build_id"
    t.index ["inventory_item_id"], name: "index_build_lines_on_inventory_item_id"
    t.index ["linked_recipe_id"], name: "index_build_lines_on_linked_recipe_id"
    t.check_constraint "unit::text = ANY (ARRAY['oz'::character varying::text, 'ml'::character varying::text, 'L'::character varying::text, 'tsp'::character varying::text, 'BS'::character varying::text, 'dash'::character varying::text, 'drops'::character varying::text, 'sprays'::character varying::text])", name: "build_lines_unit_check"
  end

  create_table "builds", force: :cascade do |t|
    t.bigint "recipe_id", null: false
    t.string "kind", null: false
    t.string "label"
    t.integer "yield_count"
    t.string "style"
    t.string "glass"
    t.string "ice"
    t.string "garnish"
    t.text "instructions"
    t.text "notes"
    t.integer "position", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.decimal "volume_oz", precision: 6, scale: 2
    t.index ["recipe_id"], name: "index_builds_on_recipe_id"
    t.check_constraint "kind::text = ANY (ARRAY['service'::character varying::text, 'full'::character varying::text, 'draft'::character varying::text, 'batch'::character varying::text])", name: "builds_kind_check"
    t.check_constraint "style::text = ANY (ARRAY['shaken'::character varying::text, 'stirred'::character varying::text, 'built'::character varying::text, 'freezer_door'::character varying::text, 'draft'::character varying::text])", name: "builds_style_check"
  end

  create_table "count_entries", force: :cascade do |t|
    t.bigint "count_id", null: false
    t.bigint "inventory_item_id", null: false
    t.decimal "previous", precision: 8, scale: 2, comment: "on_hand when the count started"
    t.decimal "quantity", precision: 8, scale: 2, comment: "null until counted"
    t.bigint "counted_by_id"
    t.integer "position", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["count_id", "inventory_item_id"], name: "index_count_entries_on_count_id_and_inventory_item_id", unique: true
    t.index ["count_id"], name: "index_count_entries_on_count_id"
    t.index ["counted_by_id"], name: "index_count_entries_on_counted_by_id"
    t.index ["inventory_item_id"], name: "index_count_entries_on_inventory_item_id"
  end

  create_table "counts", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.string "location", comment: "null = full count"
    t.string "status", default: "open", null: false
    t.datetime "submitted_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["status"], name: "index_counts_on_status"
    t.index ["user_id"], name: "index_counts_on_user_id"
    t.check_constraint "status::text = ANY (ARRAY['open'::character varying::text, 'submitted'::character varying::text])", name: "counts_status_check"
  end

  create_table "inventory_items", force: :cascade do |t|
    t.string "name", null: false
    t.string "category", null: false
    t.string "unit", default: "btl", null: false
    t.decimal "par", precision: 8, scale: 2, default: "0.0", null: false
    t.decimal "on_hand", precision: 8, scale: 2, default: "0.0", null: false
    t.string "location"
    t.string "vendor"
    t.bigint "recipe_id"
    t.boolean "archived", default: false, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index "lower((name)::text)", name: "index_inventory_items_on_lower_name", unique: true
    t.index ["recipe_id"], name: "index_inventory_items_on_recipe_id"
    t.check_constraint "category::text = ANY (ARRAY['spirits'::character varying::text, 'liqueurs'::character varying::text, 'wine_beer'::character varying::text, 'batches'::character varying::text, 'preps'::character varying::text, 'produce'::character varying::text, 'supplies'::character varying::text])", name: "inventory_items_category_check"
    t.check_constraint "unit::text = ANY (ARRAY['btl'::character varying::text, 'L'::character varying::text, 'case'::character varying::text, 'ea'::character varying::text])", name: "inventory_items_unit_check"
  end

  create_table "recipes", force: :cascade do |t|
    t.string "name", null: false
    t.string "slug", null: false
    t.string "kind", null: false
    t.string "section"
    t.string "status", default: "active", null: false
    t.string "base_spirit"
    t.text "description"
    t.integer "price_cents"
    t.string "shelf_life"
    t.integer "position", default: 0, null: false
    t.bigint "updated_by_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.boolean "on_menu", default: false, null: false, comment: "On the printed menu right now (the build sheet's Menu section)"
    t.index ["slug"], name: "index_recipes_on_slug", unique: true
    t.index ["updated_by_id"], name: "index_recipes_on_updated_by_id"
    t.check_constraint "kind::text = ANY (ARRAY['cocktail'::character varying::text, 'batch'::character varying::text, 'prep'::character varying::text])", name: "recipes_kind_check"
    t.check_constraint "section::text = ANY (ARRAY['rotating'::character varying::text, 'classics'::character varying::text, 'carbonated'::character varying::text, 'call'::character varying::text])", name: "recipes_section_check"
    t.check_constraint "status::text = ANY (ARRAY['active'::character varying::text, 'in_development'::character varying::text, 'needs_spec'::character varying::text, 'retired'::character varying::text])", name: "recipes_status_check"
  end

  create_table "sessions", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.string "ip_address"
    t.string "user_agent"
    t.datetime "expires_at", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["user_id"], name: "index_sessions_on_user_id"
  end

  create_table "users", force: :cascade do |t|
    t.string "name", null: false
    t.string "email_address", null: false
    t.string "password_digest", null: false
    t.string "role", default: "bartender", null: false
    t.boolean "active", default: true, null: false
    t.boolean "must_change_password", default: false, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["email_address"], name: "index_users_on_email_address", unique: true
    t.check_constraint "role::text = ANY (ARRAY['bartender'::character varying::text, 'manager'::character varying::text])", name: "users_role_check"
  end

  add_foreign_key "batch_logs", "builds", on_delete: :nullify
  add_foreign_key "batch_logs", "recipes"
  add_foreign_key "batch_logs", "users"
  add_foreign_key "build_lines", "builds"
  add_foreign_key "build_lines", "inventory_items", on_delete: :nullify
  add_foreign_key "build_lines", "recipes", column: "linked_recipe_id"
  add_foreign_key "builds", "recipes"
  add_foreign_key "count_entries", "counts"
  add_foreign_key "count_entries", "inventory_items"
  add_foreign_key "count_entries", "users", column: "counted_by_id"
  add_foreign_key "counts", "users"
  add_foreign_key "inventory_items", "recipes"
  add_foreign_key "recipes", "users", column: "updated_by_id"
  add_foreign_key "sessions", "users"
end
