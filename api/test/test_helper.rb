ENV["RAILS_ENV"] ||= "test"
require_relative "../config/environment"
require "rails/test_help"

module GraphQLTestHelper
  # Runs a query straight against the schema, as `user` (nil = signed out).
  def execute(query, user: nil, variables: {}, context: {})
    result = NovelaSchema.execute(query, variables: variables, context: { current_user: user }.merge(context))
    result.to_h
  end

  # The small placeholder menu most tests are written against (locations, vendors, a draft build).
  def load_sample_menu
    MenuSeed.load(file_fixture("sample_menu.json"), io: StringIO.new)
  end

  def error_codes(result)
    Array(result["errors"]).map { it.dig("extensions", "code") }
  end

  def assert_error_code(code, result)
    assert_includes error_codes(result), code, "expected #{code}, got #{result.inspect}"
  end
end

module ActiveSupport
  class TestCase
    parallelize(workers: :number_of_processors)
    fixtures :all
    include GraphQLTestHelper

    setup { Rails.cache.clear }
  end
end
