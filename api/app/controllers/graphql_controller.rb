class GraphqlController < ApplicationController
  # Only JSON POSTs reach the schema. A cross-site form can't send
  # application/json without a CORS preflight, which this API never grants.
  before_action :require_json

  def execute
    session = SessionCookie.read(cookies)
    context = {
      current_session: session,
      current_user: session&.user,
      cookies: cookies,
      request: request
    }
    result = NovelaSchema.execute(
      params[:query],
      variables: prepare_variables(params[:variables]),
      operation_name: params[:operationName],
      context: context
    )
    render json: result
  end

  private
    def require_json
      head :unsupported_media_type unless request.media_type == "application/json"
    end

    def prepare_variables(variables_param)
      case variables_param
      when String then variables_param.present? ? JSON.parse(variables_param) || {} : {}
      when Hash then variables_param
      when ActionController::Parameters then variables_param.to_unsafe_hash
      when nil then {}
      else raise ArgumentError, "Unexpected parameter: #{variables_param}"
      end
    end
end
