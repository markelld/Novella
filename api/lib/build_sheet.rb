require "json"

# Converts docs/build-sheet.md (the bar's recipe doc) into db/seeds/menu.json.
#
#   bin/rails menu:convert
#
# The doc is parsed as written; amounts and wording are never changed. The
# little the doc leaves implicit lives in the tables below: which batch a
# service line pours from, which bottle a line means, base spirits, and how
# the "Batching for service" blocks group into recipes. Anything the parser
# can't place lands in #skipped so the rake task can print it.
class BuildSheet
  DOC = Rails.root.join("../docs/build-sheet.md")
  OUT = Rails.root.join("db/seeds/menu.json")

  # "## " headings → what the drinks under them are. Order matters: first match wins.
  SECTIONS = [
    [ /\Adraft service builds/i, { mode: :drink, build: "draft" } ],
    [ /\Aservice builds/i, { mode: :drink, build: "service" } ],
    [ /rotating/i, { mode: :drink, build: "full", section: "rotating" } ],
    [ /\Acall classics/i, { mode: :drink, build: "full", section: "call" } ],
    [ /classics/i, { mode: :drink, build: "full", section: "classics" } ],
    [ /carbonated/i, { mode: :drink, build: "full", section: "carbonated" } ],
    [ /batching for service/i, { mode: :batches } ],
    [ /\Amenu/i, { mode: :menu } ]
  ].freeze

  BASE_SPIRITS = {
    "lulo-margarita" => "Tequila",
    "daiquiri" => "Rum",
    "espresso-martini" => "Vodka",
    "aperol-spritz" => "Aperol",
    "old-fashioned" => "Bourbon or Mezcal",
    "negroni" => "Gin or Mezcal",
    "dirty-martini" => "Gin or Vodka",
    "passionfruit-verbena" => "Vodka or Tequila",
    "blueberry-tamarind" => "Vodka or Tequila",
    "tea" => "Vodka",
    "hemingway-daiquiri" => "Rum",
    "mezcal-or-tequila-classic-margarita" => "Mezcal or Tequila",
    "sazerac" => "Rye"
  }.freeze

  # [batching heading, block label] → the recipe and size it becomes.
  # Several sizes of the same thing are one recipe with several builds.
  BATCHES = {
    [ "Paw Paw Verdita", "Spirit Batch" ] => { slug: "paw-paw-verdita-spirit-batch", name: "Paw Paw Verdita Spirit Batch", label: "Batch" },
    [ "Paw Paw Verdita", "Verdita Batch" ] => { slug: "verdita-batch", name: "Verdita Batch", label: "Batch" },
    [ "White Guava Tom Kha", "Syrup Batch" ] => { slug: "tom-kha-batch", name: "White Guava Tom Kha Batch", label: "Syrup batch" },
    [ "Cara Cara", "Batch" ] => { slug: "cara-cara-batch", name: "Cara Cara Batch", label: "Batch" },
    [ "Lulo Margarita", "Full Batch" ] => { slug: "lulo-margarita-batch", name: "Lulo Margarita Batch", label: "Full batch" },
    [ "Daiquiri", "Spirit Batch" ] => { slug: "daiquiri-spirit-batch", name: "Daiquiri Spirit Batch", label: "Spirit batch" },
    [ "Espresso Martini", "Full Batch" ] => { slug: "espresso-martini-batch", name: "Espresso Martini Batch", label: "Full batch" },
    [ "Aperol Spritz +", "Spirit Batch" ] => { slug: "aperol-spritz-batch", name: "Aperol Spritz + Batch", label: "Spirit batch" },
    [ "Whiskey Old Fashioned – SMALL BATCH – 1 750ml bottle", "Full Batch" ] =>
      { slug: "whiskey-old-fashioned-batch", name: "Whiskey Old Fashioned Batch", label: "Small batch · 1 750ml bottle" },
    [ "Mezcal Old Fashioned", "Full Batch" ] => { slug: "mezcal-old-fashioned-batch", name: "Mezcal Old Fashioned Batch", label: "Full batch" },
    [ "Mezcal Old Fashioned SMALL BATCH", "Full Batch" ] => { slug: "mezcal-old-fashioned-batch", name: "Mezcal Old Fashioned Batch", label: "Small batch" },
    [ "Negroni", "Negroni Dilution Mix" ] => { slug: "negroni-dilution-mix", name: "Negroni Dilution Mix", kind: "prep", label: "Full" },
    [ "Negroni", "Negroni Dilution Mix – SMALL BATCH" ] => { slug: "negroni-dilution-mix", name: "Negroni Dilution Mix", kind: "prep", label: "Small batch" },
    [ "Negroni", "Full Batch NEGRONI" ] => { slug: "negroni-batch", name: "Negroni Batch", label: "Full batch" },
    [ "Negroni", "Full Batch NEGRONI: 18 Cocktails – 1 liter bottle full" ] => { slug: "negroni-batch", name: "Negroni Batch", label: "1 L bottle" },
    [ "Dirty Martini", "Full Batch" ] => { slug: "dirty-martini-batch", name: "Dirty Martini Batch", label: "Full batch" },
    [ "Blueberry Tamarind Seltzer", "Keg Batch" ] => { slug: "blueberry-tamarind-seltzer", name: "Blueberry Tamarind Seltzer", label: "Keg" },
    [ "Blueberry Tamarind Seltzer", "Non Keg Batch" ] => { slug: "blueberry-tamarind-seltzer", name: "Blueberry Tamarind Seltzer", label: "Non-keg" },
    [ "Passionfruit Verbena Seltzer", "Keg Batch" ] => { slug: "passionfruit-verbena-seltzer", name: "Passionfruit Verbena Seltzer", label: "Keg" },
    [ "Passionfruit Verbena Seltzer", "Non Keg Batch" ] => { slug: "passionfruit-verbena-seltzer", name: "Passionfruit Verbena Seltzer", label: "Non-keg" },
    [ "Tea", "Sweetened Tea Batch" ] => { slug: "sweetened-tea-batch", name: "Sweetened Tea Batch", label: "Batch" }
  }.freeze

  # Lines that pour from a batch or prep. Keyed by the drink's slug ("*" = any recipe).
  LINKS = {
    "paw-paw-verdita" => { "spirit batch" => "paw-paw-verdita-spirit-batch", "verdita batch" => "verdita-batch" },
    "white-guava-tom-kha" => { "tom kha batch" => "tom-kha-batch" },
    "cara-cara" => { "full batch" => "cara-cara-batch" },
    "lulo-margarita" => { "batch" => "lulo-margarita-batch" },
    "daiquiri" => { "spirit batch" => "daiquiri-spirit-batch" },
    "espresso-martini" => { "full batch" => "espresso-martini-batch" },
    "aperol-spritz" => { "batch" => "aperol-spritz-batch" },
    # The doc's service line is just "Batch"; bourbon is the default pour.
    "old-fashioned" => { "batch" => "whiskey-old-fashioned-batch" },
    "negroni" => { "batch" => "negroni-batch" },
    "dirty-martini" => { "batch" => "dirty-martini-batch" },
    "passionfruit-verbena" => {
      "passionfruit verbena, simple, acid solution mix" => "passionfruit-verbena-seltzer", "mix from draft" => "passionfruit-verbena-seltzer"
    },
    "blueberry-tamarind" => {
      "blueberry tamarind, simple, acid solution mix" => "blueberry-tamarind-seltzer", "mix from draft" => "blueberry-tamarind-seltzer"
    },
    "*" => {
      "sweetened tea mix" => "sweetened-tea-batch",
      "tomato guajillo chile tea dilution mix" => "negroni-dilution-mix",
      "dilution mix" => "negroni-dilution-mix"
    }
  }.freeze

  # Starter inventory: [name, category, unit, other wordings the doc uses for it].
  # Batches and preps are added from the recipes above.
  INVENTORY = [
    [ "Cazadores Blanco Tequila", "spirits", "btl", [ "Blanco Tequila" ] ],
    [ "Arette Blanco Tequila", "spirits", "btl", [] ],
    [ "Yola Mezcal", "spirits", "btl", [] ],
    [ "Ilegal Mezcal", "spirits", "btl", [] ],
    [ "Judson & Moore Vodka", "spirits", "btl", [] ],
    [ "Ketel One Vodka", "spirits", "btl", [] ],
    [ "Barsol Pisco Quebranta", "spirits", "btl", [] ],
    [ "Clairin Milot Rum", "spirits", "btl", [ "Clairin Milot" ] ],
    [ "Zhumir Aguardiente", "spirits", "btl", [] ],
    [ "Plantaray 3 Stars", "spirits", "btl", [] ],
    [ "Judson & Moore Bourbon", "spirits", "btl", [] ],
    [ "Hoste Bourbon", "spirits", "btl", [] ],
    [ "Letherbee Gin", "spirits", "btl", [] ],
    [ "Condessa Gin", "spirits", "btl", [] ],
    [ "Elijah Craig Rye", "spirits", "btl", [] ],
    [ "Apologue Paw Paw Liqueur", "liqueurs", "btl", [ "Paw Paw liqueur" ] ],
    [ "Apologue Aronia Berry Liqueur", "liqueurs", "btl", [ "Aronia Berry Liqueur" ] ],
    [ "Flor de Azar", "liqueurs", "btl", [] ],
    [ "Hoste Triple Sec", "liqueurs", "btl", [] ],
    [ "Averna", "liqueurs", "btl", [] ],
    [ "Aperol", "liqueurs", "btl", [] ],
    [ "Campari", "liqueurs", "btl", [] ],
    [ "Punt e Mes", "liqueurs", "btl", [] ],
    [ "Cueva Nueva Vermouth", "liqueurs", "btl", [ "Cueva Nueva" ] ],
    [ "Dolin Dry Vermouth", "liqueurs", "btl", [] ],
    [ "Maraschino", "liqueurs", "btl", [] ],
    [ "Absinthe", "liqueurs", "btl", [] ],
    [ "Bittercube Orange", "liqueurs", "btl", [] ],
    [ "Angostura Bitters", "liqueurs", "btl", [] ],
    [ "Peychauds", "liqueurs", "btl", [] ],
    [ "Can de la Calle Agave Wine", "wine_beer", "btl", [] ],
    [ "Prosecco", "wine_beer", "btl", [] ],
    [ "High Life", "wine_beer", "case", [] ],
    [ "Modelo", "wine_beer", "case", [] ],
    [ "Soda Water", "wine_beer", "case", [ "Soda" ] ],
    [ "Simple Syrup", "preps", "L", [] ],
    [ "3.8% Acid Solution", "preps", "L", [] ],
    [ "Saline Solution", "preps", "L", [ "Saline" ] ],
    [ "Demerara Syrup", "preps", "L", [ "Demerara", "2:1 Demerara" ] ],
    [ "Verdita", "preps", "L", [] ],
    [ "Tom Kha Base", "preps", "L", [] ],
    [ "White Guava Syrup", "preps", "L", [] ],
    [ "Purple Corn / Cara Cara Syrup", "preps", "L", [] ],
    [ "Lulo Honey", "preps", "L", [] ],
    [ "Guanabana Syrup", "preps", "L", [] ],
    [ "Cacao Nib Panela Syrup", "preps", "L", [ "Cacao Nib Panela" ] ],
    [ "Lapsang Souchong Tea", "preps", "L", [ "Lapsang Souchong" ] ],
    [ "Lacto Tomatillo Brine", "preps", "L", [ "Tomatillo Brine" ] ],
    [ "Passionfruit Verbena Mix", "preps", "L", [] ],
    [ "Blueberry Tamarind Mix", "preps", "L", [] ],
    [ "Yerba Mate / Black Tea Mix", "preps", "L", [ "Yerba Mate, Black Tea Mix" ] ],
    [ "Heirloom Tomato Water", "preps", "L", [] ],
    [ "Guajillo Chile Tea", "preps", "L", [] ],
    [ "Espresso", "produce", "ea", [ "Dark Matter Espresso" ] ],
    [ "Lime Juice", "produce", "L", [] ],
    [ "Lemon Juice", "produce", "L", [] ],
    [ "Cara Cara Juice", "produce", "L", [] ],
    [ "Grapefruit Juice", "produce", "L", [] ]
  ].freeze

  UNITS = {
    "oz" => "oz", "tsp" => "tsp", "bs" => "BS", "dash" => "dash", "dashes" => "dash",
    "drop" => "drops", "drops" => "drops", "spray" => "sprays", "sprays" => "sprays",
    "liter" => "L", "liters" => "L", "ml" => "ml"
  }.freeze
  QTY = /(?<qty>\d+(?:\.\d+)?)(?<heavy>\+)?/
  LINE = /\A#{QTY}\s+(?<unit>#{UNITS.keys.join("|")})\s+(?<rest>.+)\z/i
  LITERS_PLUS_ML = /\A(?<l>\d+(?:\.\d+)?) liters? \+ (?<ml>\d+) ml (?<rest>.+)\z/i
  LINE_NOTES = [ / in bottom of glass\z/i, / \((?<note>[^)]+)\)\z/ ].freeze

  attr_reader :skipped

  def self.convert(doc: DOC, out: OUT)
    sheet = new(File.read(doc))
    File.write(out, JSON.pretty_generate(sheet.to_h) + "\n")
    sheet
  end

  def initialize(markdown)
    @markdown = markdown
    @drinks = {}      # slug → recipe row, cocktails in doc order
    @batches = {}     # slug → recipe row
    @menu = []
    @skipped = []
    parse
  end

  def to_h
    cocktails = @drinks.values.map { finish_cocktail(it) }
    recipes = cocktails + @batches.values
    {
      "_note" => "Generated from docs/build-sheet.md by `bin/rails menu:convert`. Edit the doc (or lib/build_sheet.rb), not this file.",
      "recipes" => recipes,
      "inventory" => inventory(recipes)
    }
  end

  def summary
    recipes = to_h["recipes"]
    {
      cocktails: recipes.count { it["kind"] == "cocktail" },
      batches: recipes.count { it["kind"] == "batch" },
      preps: recipes.count { it["kind"] == "prep" },
      builds: recipes.sum { it["builds"].size },
      needs_spec: recipes.count { it["status"] == "needs_spec" },
      on_menu: recipes.select { it["on_menu"] }.map { it["name"] }
    }
  end

  private
    # ── Parsing ────────────────────────────────────────────

    def parse
      context = nil
      blocks_in(@markdown, "## ").each do |heading, body|
        context = SECTIONS.find { |pattern, _| heading.match?(pattern) }&.last
        unless context
          @skipped << "Section \"#{heading}\" isn't one the converter knows; skipped."
          next
        end

        case context[:mode]
        when :drink then blocks_in(body, "### ").each { |title, text| parse_drink(title, text, context) }
        when :batches then blocks_in(body, "### ").each { |title, text| parse_batches(title, text) }
        when :menu then parse_menu(body)
        end
      end
    end

    # Splits text on lines starting with `marker`: [[heading, body], ...]
    def blocks_in(text, marker)
      text.split(/^(?=#{Regexp.escape(marker)})/).filter_map do |chunk|
        next unless chunk.start_with?(marker)

        heading, body = chunk.split("\n", 2)
        [ heading.delete_prefix(marker).strip, body.to_s ]
      end
    end

    def parse_drink(title, text, context)
      if title.match?(/without a written spec/i)
        bullets(text).each { add_needs_spec(it) }
        return
      end

      parts = title.split(" · ").map(&:strip)
      full_name = parts.shift.sub(/\s*\((service|draft)\)\z/i, "")
      spirit, name = full_name.include?(" – ") ? full_name.split(" – ", 2) : [ nil, full_name ]
      slug = name.parameterize
      volume = parts.find { it.start_with?("~") }&.then { it[/[\d.]+/].to_f }
      price = parts.find { it.start_with?("$") }&.then { (it.delete("$").to_f * 100).round }
      later = parts.any? { it.casecmp?("LATER") }

      if !context[:section] && !@drinks.key?(slug)
        @skipped << "#{title}: no full build above it to attach to; skipped."
        return
      end

      drink = @drinks[slug] ||= { "slug" => slug, "name" => name, "kind" => "cocktail", "builds" => [] }
      if context[:section]
        drink["section"] = context[:section]
        drink["base_spirit"] = spirit || BASE_SPIRITS[slug]
        drink["price_cents"] = price
        drink["status"] = later ? "in_development" : "active"
      end

      build = parse_build(slug, context[:build], text, volume)
      descriptions = text.lines.map(&:strip).grep(/\A\*[^*].*\*\z/).map { it[1..-2] }
      drink["description"] = descriptions.join("\n") if descriptions.any?
      drink["builds"] << build
    end

    def parse_build(slug, kind, text, volume)
      build = { "kind" => kind, "label" => { "service" => "Service", "draft" => "Draft", "full" => "Full build" }[kind] }
      build["volume_oz"] = volume if volume
      lines = []
      method = []
      notes = []
      sub_list = nil

      text.each_line(chomp: true).map(&:strip).reject(&:empty?).each do |row|
        case row
        when /\A(Glass|Ice|Garnish):\s*(.+)\z/ then build[$1.downcase] = $2
        when /\A- (.+)\z/ then sub_list ? sub_list << $1 : lines << parse_line(slug, $1)
        when /\A\*[^*].*\*\z/ then next # menu description
        when /\A\*(.+)\z/ then notes << $1.strip
        when /\ABuild:\z/ then sub_list = nil
        when /\A(.+):\z/
          # e.g. the Tea draft's "Full Batch:" — already its own batch recipe.
          sub_list = []
          @skipped << "#{slug} (#{kind}): \"#{$1}\" list left out (it's the batch recipe)."
        else method << row
        end
      end

      instructions = method.join("\n")
      build["style"] = style_for(kind, instructions)
      build["instructions"] = instructions.presence
      build["notes"] = notes.join("\n").presence
      build["lines"] = lines.compact
      build.compact
    end

    def parse_batches(title, text)
      text.split(/^(?=[^-\s][^\n]*:)/).each do |chunk|
        head, body = chunk.split("\n", 2)
        next unless head&.include?(":") && !head.start_with?("- ")

        label, tail = head.split(":", 2).map(&:strip)
        config = BATCHES[[ title, head.strip ]] || BATCHES[[ title, label ]]
        unless config
          @skipped << "Batch \"#{title} / #{label}\" isn't in BuildSheet::BATCHES; skipped."
          next
        end

        yield_count, extra = tail.to_s.split(/\s+–\s+/, 2)
        recipe = @batches[config[:slug]] ||= {
          "slug" => config[:slug], "name" => config[:name], "kind" => config.fetch(:kind, "batch"), "builds" => []
        }
        recipe["builds"] << {
          "kind" => "batch",
          "label" => config[:label],
          "yield_count" => yield_count.to_s[/\d+/]&.to_i,
          "notes" => extra,
          "lines" => bullets(body.to_s).filter_map { parse_line(config[:slug], it) }
        }.compact
      end
    end

    def parse_menu(text)
      group = nil
      text.each_line(chomp: true).map(&:strip).reject(&:empty?).each do |row|
        if row.end_with?(":") then group = row.chomp(":")
        elsif row.start_with?("- ") && group == "Rotating" then @menu << row.delete_prefix("- ")
        elsif row.start_with?("- ") && group == "Beer" then next # stocked as wine & beer inventory
        else @skipped << "Menu: \"#{row.delete_prefix('- ')}\" isn't a recipe; not stored."
        end
      end
    end

    def bullets(text) = text.lines.map(&:strip).grep(/\A- /).map { it.delete_prefix("- ") }

    def parse_line(slug, text)
      match = LITERS_PLUS_ML.match(text)
      line =
        if match
          { "quantity" => match[:l].to_f + match[:ml].to_f / 1000, "unit" => "L", "ingredient" => match[:rest] }
        elsif (match = LINE.match(text))
          { "quantity" => match[:qty].to_f, "heavy" => match[:heavy].present?, "unit" => UNITS.fetch(match[:unit].downcase),
            "ingredient" => match[:rest] }
        end
      unless line
        @skipped << "#{slug}: couldn't read \"#{text}\"."
        return
      end

      LINE_NOTES.each do |pattern|
        found = line["ingredient"].match(pattern) or next
        line["note"] = found.names.include?("note") ? found[:note] : found[0].strip
        line["ingredient"] = line["ingredient"].sub(pattern, "")
      end
      line.delete("heavy") unless line["heavy"]
      line["quantity"] = line["quantity"].round(3)
      line["quantity"] = line["quantity"].to_i if line["quantity"] == line["quantity"].to_i

      key = line["ingredient"].downcase
      linked = LINKS.dig(slug, key) || LINKS.dig("*", key)
      line["linked_recipe"] = linked if linked
      line["item"] = item_names[key] if item_names[key] && item_names[key].casecmp?(line["ingredient"]) == false
      line
    end

    def style_for(kind, instructions)
      return "draft" if kind == "draft"
      return "freezer_door" if instructions.match?(/freezer door/i)
      return "shaken" if instructions.match?(/\bshake/i)
      return "stirred" if instructions.match?(/\bstir/i)

      "built" if instructions.present?
    end

    def add_needs_spec(name)
      slug = name.parameterize
      slug = "#{slug}-call" if @drinks.key?(slug)
      @drinks[slug] = { "slug" => slug, "name" => name, "kind" => "cocktail", "section" => "call", "status" => "needs_spec", "builds" => [] }
    end

    # Service · Draft · Full, so "first build" is the right fallback everywhere.
    def finish_cocktail(drink)
      order = %w[service draft full]
      drink["builds"] = drink["builds"].sort_by.with_index { |b, i| [ order.index(b["kind"]) || 9, i ] }
      # The doc gives the pour on the full build's heading; most service builds don't repeat it.
      full_volume = drink["builds"].find { it["kind"] == "full" }&.dig("volume_oz")
      drink["builds"].each { it["volume_oz"] ||= full_volume if full_volume }
      drink["on_menu"] = @menu.any? { drink["name"].casecmp?(it) }
      unless drink["status"] == "needs_spec" || drink["builds"].any? { it["kind"] == "service" } || drink["section"] == "call"
        @skipped << "#{drink['name']}: no service build in the doc."
      end
      drink.slice("slug", "name", "kind", "section", "status", "on_menu", "base_spirit", "description", "price_cents", "builds").compact
    end

    # ── Inventory ──────────────────────────────────────────

    def item_names
      @item_names ||= INVENTORY.each_with_object({}) do |(name, _, _, aliases), map|
        ([ name ] + aliases).each { map[it.downcase] = name }
      end
    end

    def inventory(recipes)
      bottles = INVENTORY.map { |name, category, unit, _| { "name" => name, "category" => category, "unit" => unit } }
      made = recipes.select { %w[batch prep].include?(it["kind"]) }.map do |recipe|
        { "name" => recipe["name"], "category" => recipe["kind"] == "prep" ? "preps" : "batches", "unit" => "L", "recipe" => recipe["slug"] }
      end
      bottles + made
    end
end
