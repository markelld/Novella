# Serves the built web app (web/dist, copied in by the Dockerfile). Hashed files
# under /assets come straight from public/; this is only the HTML shell, which
# must never be cached so a deploy reaches everyone on their next page load.
class WebAppController < ApplicationController
  INDEX = Rails.root.join("app/views/web_app/index.html")

  def show
    return head :not_found unless INDEX.exist?

    response.headers["Cache-Control"] = "no-cache"
    send_file INDEX, type: "text/html", disposition: "inline"
  end
end
