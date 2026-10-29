namespace :menu do
  desc "Regenerate db/seeds/menu.json from docs/build-sheet.md"
  task convert: :environment do
    sheet = BuildSheet.convert
    puts "Wrote #{BuildSheet::OUT.relative_path_from(Rails.root)}: #{sheet.summary.except(:on_menu).map { |k, v| "#{v} #{k.to_s.tr('_', ' ')}" }.join(', ')}."
    puts "On the menu: #{sheet.summary[:on_menu].join(', ')}"
    next if sheet.skipped.empty?

    puts "Not converted (review these):"
    sheet.skipped.each { puts "  - #{it}" }
  end
end
