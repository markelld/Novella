require "test_helper"

class SchemaDumpTest < ActiveSupport::TestCase
  test "schema.graphql matches the live schema" do
    dumped = Rails.root.join("schema.graphql").read
    assert_equal NovelaSchema.to_definition, dumped,
      "schema.graphql is stale. Run `bin/rails graphql:schema:dump`, then `npm run codegen` in web/."
  end
end
