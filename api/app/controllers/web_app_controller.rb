# Serves the built web app (web/dist, copied in by the Dockerfile). Hashed files
# under /assets come straight from public/; this is only the HTML shell, which
# must never be cached so a deploy reaches everyone on their next page load.
class WebAppController < ApplicationController
  class_attribute :index, default: Rails.root.join("app/views/web_app/index.html")

  def show
    return head :not_found unless index.exist?

    response.headers["Cache-Control"] = "no-cache"
    send_file index, type: "text/html", disposition: "inline"
  end
end
