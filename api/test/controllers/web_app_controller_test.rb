require "test_helper"

class WebAppControllerTest < ActionDispatch::IntegrationTest
  setup do
    FileUtils.mkdir_p(WebAppController::INDEX.dirname)
    File.write(WebAppController::INDEX, "<!doctype html><title>Bar Novela</title>")
  end

  teardown { FileUtils.rm_rf(WebAppController::INDEX.dirname) }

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
end
