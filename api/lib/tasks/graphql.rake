namespace :graphql do
  namespace :schema do
    desc "Write the GraphQL schema to schema.graphql (the web app's codegen reads it)"
    task dump: :environment do
      path = Rails.root.join("schema.graphql")
      File.write(path, NovelaSchema.to_definition)
      puts "Wrote #{path.relative_path_from(Rails.root)}"
    end
  end
end
