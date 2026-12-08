require "test_helper"

class RecipePhotoTest < ActiveSupport::TestCase
  SET_PHOTO = <<~GQL
    mutation($id: ID!, $photo: String) {
      setRecipePhoto(id: $id, photo: $photo) { recipe { photoUrl updatedBy { name } } errors { field message } }
    }
  GQL

  setup do
    load_sample_menu
    @png = Base64.strict_encode64(file_fixture("photo.png").binread)
    @negroni = Recipe.find_by!(slug: "sample-negroni")
  end

  def set_photo(photo, user: users(:head_bartender))
    execute(SET_PHOTO, user: user, variables: { "id" => @negroni.id.to_s, "photo" => photo })
  end

  def photo_url = execute('{ recipe(slug: "sample-negroni") { photoUrl } }').dig("data", "recipe", "photoUrl")

  test "a recipe has no photo until one is added" do
    assert_nil photo_url
  end

  test "head bartenders add a photo, and anyone sees it" do
    payload = set_photo(@png).dig("data", "setRecipePhoto")
    assert_empty payload["errors"]
    assert_equal users(:head_bartender).name, payload.dig("recipe", "updatedBy", "name")
    assert_match %r{\A/rails/active_storage/blobs/proxy/.+/sample-negroni\.png\z}, photo_url
    assert_equal "image/png", @negroni.reload.photo.content_type
  end

  test "a new photo replaces the old one, and null removes it" do
    set_photo(@png)
    first = @negroni.reload.photo.blob
    set_photo(@png)
    assert_not_equal first, @negroni.reload.photo.blob

    assert_empty set_photo(nil).dig("data", "setRecipePhoto", "errors")
    assert_nil photo_url
  end

  test "rejects files that aren't images" do
    errors = set_photo(Base64.strict_encode64("%PDF-1.4 not a photo")).dig("data", "setRecipePhoto", "errors")
    assert_equal [ { "field" => "photo", "message" => "Photo must be a JPEG, PNG or WebP image." } ], errors
    assert_not @negroni.reload.photo.attached?
  end

  test "rejects anything that isn't base64" do
    assert_equal "Photo couldn't be read.", set_photo("not base64!").dig("data", "setRecipePhoto", "errors", 0, "message")
  end

  test "rejects photos over 5 MB" do
    big = Base64.strict_encode64(file_fixture("photo.png").binread + ("\0" * 5.megabytes))
    assert_equal "Photo must be 5 MB or smaller.", set_photo(big).dig("data", "setRecipePhoto", "errors", 0, "message")
  end

  test "refuses photos until storage is set up" do
    Rails.configuration.x.photo_storage = false
    assert_match "isn't set up yet", set_photo(@png).dig("data", "setRecipePhoto", "errors", 0, "message")
    assert_not @negroni.reload.photo.attached?
  ensure
    Rails.configuration.x.photo_storage = true
  end

  test "bartenders, head bartenders, owners and admins change photos" do
    %i[bartender head_bartender owner admin].each do |name|
      assert_empty set_photo(@png, user: users(name)).dig("data", "setRecipePhoto", "errors"), name
    end
  end

  test "beverage directors can't change photos, and signed-out visitors can't either" do
    assert_error_code "FORBIDDEN", set_photo(@png, user: users(:director))
    assert_error_code "UNAUTHENTICATED", set_photo(@png, user: nil)
    assert_not @negroni.reload.photo.attached?
  end

  test "me.addsPhotos says who sees the photo buttons" do
    adds = User::ROLES.to_h { [ it, execute("{ me { addsPhotos } }", user: User.new(role: it)).dig("data", "me", "addsPhotos") ] }
    assert_equal({ "bartender" => true, "head_bartender" => true, "beverage_director" => false, "owner" => true, "admin" => true }, adds)
  end
end
