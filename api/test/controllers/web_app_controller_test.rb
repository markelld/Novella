require "test_helper"

class WebAppControllerTest < ActionDispatch::IntegrationTest
  # Each test gets its own built page, so parallel workers don't race over one file.
  setup do
    @dir = Dir.mktmpdir
    @built_index = WebAppController.index
    WebAppController.index = Pathname(@dir).join("index.html")
    WebAppController.index.write("<!doctype html><title>Bar Novela</title>")
  end

  teardown do
    WebAppController.index = @built_index
    FileUtils.rm_rf(@dir)
  end

  test "page URLs get the web app, uncached" do
    [ "/", "/inventory", "/recipes/negroni", "/reset-password?token=abc" ].each do |path|
      get path, headers: { "Accept" => "text/html" }
      assert_response :success, path
      assert_includes response.body, "<title>Bar Novela</title>"
      assert_equal "no-cache", response.headers["Cache-Control"]
    end
  end

  test "the API, the health check and missing files aren't swallowed" do
    get "/up"
    assert_response :success
    refute_includes response.body, "Bar Novela"
    get "/assets/missing.js"
    assert_response :not_found
  end

  test "recipe photos are served, even when opened in a browser tab" do
    load_sample_menu
    recipe = Recipe.find_by!(slug: "sample-negroni")
    recipe.photo.attach(io: file_fixture("photo.png").open, filename: "sample-negroni.png")

    get Rails.application.routes.url_helpers.rails_storage_proxy_path(recipe.photo, only_path: true), headers: { "Accept" => "text/html" }
    assert_response :success
    assert_equal "image/png", response.media_type
    assert_match "max-age=", response.headers["Cache-Control"]
  end
end
