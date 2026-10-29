module Errors
  class Coded < GraphQL::ExecutionError
    def initialize(message = self.class::MESSAGE)
      super(message, extensions: { "code" => self.class::CODE })
    end
  end

  class Unauthenticated < Coded
    CODE = "UNAUTHENTICATED"
    MESSAGE = "Sign in to see this."
  end

  class Forbidden < Coded
    CODE = "FORBIDDEN"
    MESSAGE = "Managers only."
  end

  class RateLimited < Coded
    CODE = "RATE_LIMITED"
    MESSAGE = "Too many sign-in attempts. Try again in a few minutes."
  end

  class NotFound < Coded
    CODE = "NOT_FOUND"
    MESSAGE = "Not found."
  end
end
