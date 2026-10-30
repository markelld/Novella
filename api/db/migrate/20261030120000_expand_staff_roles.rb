class ExpandStaffRoles < ActiveRecord::Migration[8.1]
  ROLES = %w[bartender head_bartender beverage_director owner admin].freeze

  def up
    remove_check_constraint :users, name: "users_role_check"
    execute "UPDATE users SET role = 'owner' WHERE role = 'manager'"
    add_check_constraint :users, "role IN (#{ROLES.map { "'#{it}'" }.join(', ')})", name: "users_role_check"
  end

  def down
    remove_check_constraint :users, name: "users_role_check"
    execute "UPDATE users SET role = 'manager' WHERE role <> 'bartender'"
    add_check_constraint :users, "role IN ('bartender', 'manager')", name: "users_role_check"
  end
end
