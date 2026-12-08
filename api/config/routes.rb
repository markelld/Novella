Rails.application.routes.draw do
  post "/graphql", to: "graphql#execute"

  get "up" => "rails/health#show", as: :rails_health_check

  # In production every other page is the web app; React Router takes it from there.
  root "web_app#show"
  get "*path", to: "web_app#show", constraints: ->(request) { request.format.html? && !request.path.start_with?("/rails/") }
end
