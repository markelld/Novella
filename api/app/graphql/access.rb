# Role checks shared by fields, types and resolvers.
#   :staff   → any signed-in, active user
#   :manager → head bartender and up (User::MANAGER_ROLES)
module Access
  LEVELS = %i[public staff manager].freeze

  module_function

  def allowed?(level, user)
    case level
    when nil, :public then true
    when :staff then user.present?
    when :manager then user&.manager? || false
    else raise ArgumentError, "Unknown access level #{level.inspect}"
    end
  end

  # The error to raise when a check fails: signed out → UNAUTHENTICATED, wrong role → FORBIDDEN.
  def error_for(context)
    context[:current_user] ? Errors::Forbidden.new : Errors::Unauthenticated.new
  end
end
