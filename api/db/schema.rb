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

ActiveRecord::Schema[8.1].define(version: 2026_12_07_201110) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"

  create_table "active_storage_attachments", force: :cascade do |t|
    t.string "name", null: false
    t.string "record_type", null: false
    t.bigint "record_id", null: false
    t.bigint "blob_id", null: false
    t.datetime "created_at", null: false
    t.index ["blob_id"], name: "index_active_storage_attachments_on_blob_id"
    t.index ["record_type", "record_id", "name", "blob_id"], name: "index_active_storage_attachments_uniqueness", unique: true
  end

  create_table "active_storage_blobs", force: :cascade do |t|
    t.string "key", null: false
    t.string "filename", null: false
    t.string "content_type"
    t.text "metadata"
    t.string "service_name", null: false
    t.bigint "byte_size", null: false
    t.string "checksum"
    t.datetime "created_at", null: false
    t.index ["key"], name: "index_active_storage_blobs_on_key", unique: true
  end

  create_table "active_storage_variant_records", force: :cascade do |t|
    t.bigint "blob_id", null: false
    t.string "variation_digest", null: false
    t.index ["blob_id", "variation_digest"], name: "index_active_storage_variant_records_uniqueness", unique: true
  end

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
    t.check_constraint "unit::text = ANY (ARRAY['oz'::character varying, 'ml'::character varying, 'L'::character varying, 'tsp'::character varying, 'BS'::character varying, 'dash'::character varying, 'drops'::character varying, 'sprays'::character varying]::text[])", name: "build_lines_unit_check"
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
    t.check_constraint "kind::text = ANY (ARRAY['service'::character varying, 'full'::character varying, 'draft'::character varying, 'batch'::character varying]::text[])", name: "builds_kind_check"
    t.check_constraint "style::text = ANY (ARRAY['shaken'::character varying, 'stirred'::character varying, 'built'::character varying, 'freezer_door'::character varying, 'draft'::character varying]::text[])", name: "builds_style_check"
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
    t.check_constraint "status::text = ANY (ARRAY['open'::character varying, 'submitted'::character varying]::text[])", name: "counts_status_check"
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
    t.check_constraint "category::text = ANY (ARRAY['spirits'::character varying, 'liqueurs'::character varying, 'wine_beer'::character varying, 'batches'::character varying, 'preps'::character varying, 'produce'::character varying, 'supplies'::character varying]::text[])", name: "inventory_items_category_check"
    t.check_constraint "unit::text = ANY (ARRAY['btl'::character varying, 'L'::character varying, 'case'::character varying, 'ea'::character varying]::text[])", name: "inventory_items_unit_check"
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
    t.check_constraint "kind::text = ANY (ARRAY['cocktail'::character varying, 'batch'::character varying, 'prep'::character varying]::text[])", name: "recipes_kind_check"
    t.check_constraint "section::text = ANY (ARRAY['rotating'::character varying, 'classics'::character varying, 'carbonated'::character varying, 'call'::character varying]::text[])", name: "recipes_section_check"
    t.check_constraint "status::text = ANY (ARRAY['active'::character varying, 'in_development'::character varying, 'needs_spec'::character varying, 'retired'::character varying]::text[])", name: "recipes_status_check"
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

  create_table "solid_cache_entries", force: :cascade do |t|
    t.binary "key", null: false
    t.binary "value", null: false
    t.datetime "created_at", null: false
    t.bigint "key_hash", null: false
    t.integer "byte_size", null: false
    t.index ["byte_size"], name: "index_solid_cache_entries_on_byte_size"
    t.index ["key_hash", "byte_size"], name: "index_solid_cache_entries_on_key_hash_and_byte_size"
    t.index ["key_hash"], name: "index_solid_cache_entries_on_key_hash", unique: true
  end

  create_table "solid_queue_batch_executions", force: :cascade do |t|
    t.bigint "job_id", null: false
    t.bigint "batch_id", null: false
    t.datetime "created_at", null: false
    t.index ["batch_id"], name: "index_solid_queue_batch_executions_on_batch_id"
    t.index ["job_id"], name: "index_solid_queue_batch_executions_on_job_id", unique: true
  end

  create_table "solid_queue_batches", force: :cascade do |t|
    t.string "active_job_batch_id"
    t.string "description"
    t.text "on_finish"
    t.text "on_success"
    t.text "on_failure"
    t.text "metadata"
    t.integer "total_jobs", default: 0, null: false
    t.integer "completed_jobs", default: 0, null: false
    t.integer "failed_jobs", default: 0, null: false
    t.datetime "enqueued_at"
    t.datetime "finished_at"
    t.datetime "failed_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["active_job_batch_id"], name: "index_solid_queue_batches_on_active_job_batch_id", unique: true
    t.index ["finished_at"], name: "index_solid_queue_batches_on_finished_at"
  end

  create_table "solid_queue_blocked_executions", force: :cascade do |t|
    t.bigint "job_id", null: false
    t.string "queue_name", null: false
    t.integer "priority", default: 0, null: false
    t.string "concurrency_key", null: false
    t.datetime "expires_at", null: false
    t.datetime "created_at", null: false
    t.index ["concurrency_key", "priority", "job_id"], name: "index_solid_queue_blocked_executions_for_release"
    t.index ["expires_at", "concurrency_key"], name: "index_solid_queue_blocked_executions_for_maintenance"
    t.index ["job_id"], name: "index_solid_queue_blocked_executions_on_job_id", unique: true
  end

  create_table "solid_queue_claimed_executions", force: :cascade do |t|
    t.bigint "job_id", null: false
    t.bigint "process_id"
    t.datetime "created_at", null: false
    t.index ["job_id"], name: "index_solid_queue_claimed_executions_on_job_id", unique: true
    t.index ["process_id", "job_id"], name: "index_solid_queue_claimed_executions_on_process_id_and_job_id"
  end

  create_table "solid_queue_failed_executions", force: :cascade do |t|
    t.bigint "job_id", null: false
    t.text "error"
    t.datetime "created_at", null: false
    t.index ["job_id"], name: "index_solid_queue_failed_executions_on_job_id", unique: true
  end

  create_table "solid_queue_jobs", force: :cascade do |t|
    t.string "queue_name", null: false
    t.string "class_name", null: false
    t.text "arguments"
    t.integer "priority", default: 0, null: false
    t.string "active_job_id"
    t.datetime "scheduled_at"
    t.datetime "finished_at"
    t.string "concurrency_key"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.bigint "batch_id"
    t.index ["active_job_id"], name: "index_solid_queue_jobs_on_active_job_id"
    t.index ["batch_id"], name: "index_solid_queue_jobs_on_batch_id"
    t.index ["class_name"], name: "index_solid_queue_jobs_on_class_name"
    t.index ["finished_at"], name: "index_solid_queue_jobs_on_finished_at"
    t.index ["queue_name", "finished_at"], name: "index_solid_queue_jobs_for_filtering"
    t.index ["scheduled_at", "finished_at"], name: "index_solid_queue_jobs_for_alerting"
  end

  create_table "solid_queue_pauses", force: :cascade do |t|
    t.string "queue_name", null: false
    t.datetime "created_at", null: false
    t.index ["queue_name"], name: "index_solid_queue_pauses_on_queue_name", unique: true
  end

  create_table "solid_queue_processes", force: :cascade do |t|
    t.string "kind", null: false
    t.datetime "last_heartbeat_at", null: false
    t.bigint "supervisor_id"
    t.integer "pid", null: false
    t.string "hostname"
    t.text "metadata"
    t.datetime "created_at", null: false
    t.string "name", null: false
    t.index ["last_heartbeat_at"], name: "index_solid_queue_processes_on_last_heartbeat_at"
    t.index ["name", "supervisor_id"], name: "index_solid_queue_processes_on_name_and_supervisor_id", unique: true
    t.index ["supervisor_id"], name: "index_solid_queue_processes_on_supervisor_id"
  end

  create_table "solid_queue_ready_executions", force: :cascade do |t|
    t.bigint "job_id", null: false
    t.string "queue_name", null: false
    t.integer "priority", default: 0, null: false
    t.datetime "created_at", null: false
    t.index ["job_id"], name: "index_solid_queue_ready_executions_on_job_id", unique: true
    t.index ["priority", "job_id"], name: "index_solid_queue_poll_all"
    t.index ["queue_name", "priority", "job_id"], name: "index_solid_queue_poll_by_queue"
  end

  create_table "solid_queue_recurring_executions", force: :cascade do |t|
    t.bigint "job_id", null: false
    t.string "task_key", null: false
    t.datetime "run_at", null: false
    t.datetime "created_at", null: false
    t.index ["job_id"], name: "index_solid_queue_recurring_executions_on_job_id", unique: true
    t.index ["task_key", "run_at"], name: "index_solid_queue_recurring_executions_on_task_key_and_run_at", unique: true
  end

  create_table "solid_queue_recurring_tasks", force: :cascade do |t|
    t.string "key", null: false
    t.string "schedule", null: false
    t.string "command", limit: 2048
    t.string "class_name"
    t.text "arguments"
    t.string "queue_name"
    t.integer "priority", default: 0
    t.boolean "static", default: true, null: false
    t.text "description"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["key"], name: "index_solid_queue_recurring_tasks_on_key", unique: true
    t.index ["static"], name: "index_solid_queue_recurring_tasks_on_static"
  end

  create_table "solid_queue_scheduled_executions", force: :cascade do |t|
    t.bigint "job_id", null: false
    t.string "queue_name", null: false
    t.integer "priority", default: 0, null: false
    t.datetime "scheduled_at", null: false
    t.datetime "created_at", null: false
    t.index ["job_id"], name: "index_solid_queue_scheduled_executions_on_job_id", unique: true
    t.index ["scheduled_at", "priority", "job_id"], name: "index_solid_queue_dispatch_all"
  end

  create_table "solid_queue_semaphores", force: :cascade do |t|
    t.string "key", null: false
    t.integer "value", default: 1, null: false
    t.datetime "expires_at", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["expires_at"], name: "index_solid_queue_semaphores_on_expires_at"
    t.index ["key", "value"], name: "index_solid_queue_semaphores_on_key_and_value"
    t.index ["key"], name: "index_solid_queue_semaphores_on_key", unique: true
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
    t.check_constraint "role::text = ANY (ARRAY['bartender'::character varying, 'head_bartender'::character varying, 'beverage_director'::character varying, 'owner'::character varying, 'admin'::character varying]::text[])", name: "users_role_check"
  end

  add_foreign_key "active_storage_attachments", "active_storage_blobs", column: "blob_id"
  add_foreign_key "active_storage_variant_records", "active_storage_blobs", column: "blob_id"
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
  add_foreign_key "solid_queue_batch_executions", "solid_queue_batches", column: "batch_id", on_delete: :cascade
  add_foreign_key "solid_queue_batch_executions", "solid_queue_jobs", column: "job_id", on_delete: :cascade
  add_foreign_key "solid_queue_blocked_executions", "solid_queue_jobs", column: "job_id", on_delete: :cascade
  add_foreign_key "solid_queue_claimed_executions", "solid_queue_jobs", column: "job_id", on_delete: :cascade
  add_foreign_key "solid_queue_failed_executions", "solid_queue_jobs", column: "job_id", on_delete: :cascade
  add_foreign_key "solid_queue_ready_executions", "solid_queue_jobs", column: "job_id", on_delete: :cascade
  add_foreign_key "solid_queue_recurring_executions", "solid_queue_jobs", column: "job_id", on_delete: :cascade
  add_foreign_key "solid_queue_scheduled_executions", "solid_queue_jobs", column: "job_id", on_delete: :cascade
end
