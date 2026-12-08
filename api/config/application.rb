require_relative "boot"

require "rails/all"

# Require the gems listed in Gemfile, including any gems
# you've limited to :test, :development, or :production.
Bundler.require(*Rails.groups)

module Api
  class Application < Rails::Application
    # Initialize configuration defaults for originally generated Rails version.
    config.load_defaults 8.1

    # Please, add to the `ignore` list any other `lib` subdirectories that do
    # not contain `.rb` files, or that should not be reloaded or eager loaded.
    # Common ones are `templates`, `generators`, or `middleware`, for example.
    config.autoload_lib(ignore: %w[assets tasks])

    # Configuration for the application, engines, and railties goes here.
    #
    # These settings can be overridden in specific environments using the files
    # in config/environments, which are processed later.
    #
    # config.time_zone = "Central Time (US & Canada)"
    # config.eager_load_paths << Rails.root.join("extras")

    # Only loads a smaller set of middleware suitable for API only apps.
    # Middleware like session, flash, cookies can be added back manually.
    # Skip views, helpers and assets when generating a new resource.
    config.api_only = true

    # The API authenticates with a signed session cookie, so put cookies back.
    config.middleware.use ActionDispatch::Cookies

    # Recipe photos are resized in the browser before upload, so no image
    # processing here (and no libvips in the Docker image).
    config.active_storage.variant_processor = :disabled
    config.x.photo_storage = true

    # Links in emails point at the web app, not this API.
    config.x.web_url = "http://localhost:5173"
    config.x.mail_from = "Bar Novela <no-reply@novela.test>"
  end
end
