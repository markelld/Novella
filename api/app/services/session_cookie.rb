# Reads and writes the signed, httpOnly session cookie that authenticates staff.
module SessionCookie
  NAME = :session_id

  module_function

  def read(cookies)
    id = cookies.signed[NAME]
    return unless id

    Session.live.joins(:user).merge(User.active).includes(:user).find_by(id: id)
  end

  def write(cookies, session, remember:)
    cookie = {
      value: session.id,
      httponly: true,
      same_site: :lax,
      secure: Rails.env.production?
    }
    # Without expires the browser drops the cookie when it closes.
    cookie[:expires] = session.expires_at if remember
    cookies.signed[NAME] = cookie
  end

  def clear(cookies)
    cookies.delete(NAME)
  end
end
