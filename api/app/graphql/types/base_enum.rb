module Types
  class BaseEnum < GraphQL::Schema::Enum
    def self.default_graphql_name = super.delete_suffix("Enum")

    # Exposes each Rails enum string as an UPPERCASE GraphQL value.
    def self.values_from(*strings)
      strings.flatten.each { |s| value s.to_s.upcase, value: s.to_s }
    end
  end
end
