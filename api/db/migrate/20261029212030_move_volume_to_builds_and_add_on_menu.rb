# Pour volume differs per build (Espresso Martini: ~5.5 oz full, ~6 oz service),
# and what's shown comes from the default build, so it lives on builds now.
class MoveVolumeToBuildsAndAddOnMenu < ActiveRecord::Migration[8.1]
  def up
    add_column :builds, :volume_oz, :decimal, precision: 6, scale: 2
    execute <<~SQL
      UPDATE builds SET volume_oz = recipes.volume_oz
      FROM recipes WHERE builds.recipe_id = recipes.id AND builds.kind <> 'batch'
    SQL
    remove_column :recipes, :volume_oz

    add_column :recipes, :on_menu, :boolean, null: false, default: false,
      comment: "On the printed menu right now (the build sheet's Menu section)"
  end

  def down
    remove_column :recipes, :on_menu
    add_column :recipes, :volume_oz, :decimal, precision: 6, scale: 2
    execute <<~SQL
      UPDATE recipes SET volume_oz = (
        SELECT volume_oz FROM builds WHERE builds.recipe_id = recipes.id ORDER BY (kind = 'service') DESC, position LIMIT 1
      )
    SQL
    remove_column :builds, :volume_oz
  end
end
