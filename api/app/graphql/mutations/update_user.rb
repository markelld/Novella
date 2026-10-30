module Mutations
  class UpdateUser < BaseMutation
    argument :id, ID
    argument :input, Types::UpdateUserInputType

    field :user, Types::UserType

    def resolve(id:, input:)
      user = User.find(id)
      attrs = input.to_h
      error = permission_error(user, attrs)
      return { user: nil, errors: error } if error

      user.update(attrs) ? { user: user, errors: [] } : { user: nil, errors: user_errors(user) }
    end

    private
      def permission_error(user, attrs)
        changing_role = attrs[:role] && attrs[:role] != user.role
        deactivating = attrs[:active] == false && user.active?

        if user == current_user
          return user_error("You can't change your own role.", field: "role") if changing_role
          return user_error("You can't deactivate yourself.", field: "active") if deactivating
          return nil
        end

        return user_error("You can't change a #{user.role.humanize.downcase}'s account.") unless current_user.can_manage?(user)
        if changing_role && !attrs[:role].in?(current_user.assignable_roles)
          return user_error("You can't make someone #{attrs[:role].humanize.downcase}.", field: "role")
        end
        if (changing_role || deactivating) && user.owner? && user.active? && User.active.owner.count == 1
          return user_error("There has to be at least one active owner.", field: changing_role ? "role" : "active")
        end
        nil
      end
  end
end
