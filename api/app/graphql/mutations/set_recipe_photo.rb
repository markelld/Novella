module Mutations
  # The web app shrinks the photo before sending it, so a few hundred KB of
  # base64 in the JSON body is the normal case; the cap is a backstop.
  class SetRecipePhoto < RecipeMutation
    TYPES = { "image/jpeg" => "jpg", "image/png" => "png", "image/webp" => "webp" }.freeze
    MAX_BYTES = 5.megabytes

    argument :id, ID
    argument :photo, String, required: false,
      description: "Base64-encoded JPEG, PNG or WebP, up to 5 MB. Null removes the photo."

    def resolve(id:, photo:)
      recipe = Recipe.find(id)
      unless Rails.configuration.x.photo_storage
        return { recipe: nil, errors: user_error("Photo storage isn't set up yet. Ask the admin to finish setting up photos.", field: "photo") }
      end

      if photo.nil?
        recipe.photo.purge_later
      else
        bytes = Base64.strict_decode64(photo) rescue nil
        return { recipe: nil, errors: user_error("Photo couldn't be read.", field: "photo") } if bytes.nil?
        return { recipe: nil, errors: user_error("Photo must be 5 MB or smaller.", field: "photo") } if bytes.bytesize > MAX_BYTES

        type = Marcel::MimeType.for(StringIO.new(bytes))
        return { recipe: nil, errors: user_error("Photo must be a JPEG, PNG or WebP image.", field: "photo") } unless TYPES.key?(type)

        recipe.photo.attach(io: StringIO.new(bytes), filename: "#{recipe.slug}.#{TYPES[type]}", content_type: type, identify: false)
      end

      recipe.update!(updated_by: current_user)
      { recipe: recipe, errors: [] }
    end
  end
end
