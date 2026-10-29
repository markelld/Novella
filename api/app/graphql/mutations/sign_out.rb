module Mutations
  class SignOut < BaseMutation
    field :success, Boolean, null: false

    def resolve
      context[:current_session]&.destroy
      SessionCookie.clear(context[:cookies]) if context[:cookies]
      context[:current_session] = context[:current_user] = nil
      { success: true, errors: [] }
    end
  end
end
