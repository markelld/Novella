# syntax=docker/dockerfile:1
# One image: the Rails API serves the built web app, so both live at one address
# and the session cookie just works. Used by Render (render.yaml); runs anywhere.
#
#   docker build -t bar-novela .
#   docker run -p 3000:3000 -e DATABASE_URL=... -e SECRET_KEY_BASE=... bar-novela

ARG RUBY_VERSION=3.4.2

# ── Web app ────────────────────────────────────────────────
FROM docker.io/library/node:22-slim AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# ── Rails base ─────────────────────────────────────────────
FROM docker.io/library/ruby:$RUBY_VERSION-slim AS base
WORKDIR /rails
RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y curl libjemalloc2 libpq5 && \
    rm -rf /var/lib/apt/lists /var/cache/apt/archives
ENV RAILS_ENV="production" \
    BUNDLE_DEPLOYMENT="1" \
    BUNDLE_PATH="/usr/local/bundle" \
    BUNDLE_WITHOUT="development:test" \
    LD_PRELOAD="libjemalloc.so.2"

# ── Gems and app code ──────────────────────────────────────
FROM base AS build
RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y build-essential git libpq-dev libyaml-dev pkg-config && \
    rm -rf /var/lib/apt/lists /var/cache/apt/archives
COPY api/Gemfile api/Gemfile.lock ./
RUN bundle install && \
    rm -rf ~/.bundle/ "${BUNDLE_PATH}"/ruby/*/cache "${BUNDLE_PATH}"/ruby/*/bundler/gems/*/.git && \
    bundle exec bootsnap precompile --gemfile
COPY api/ ./
RUN bundle exec bootsnap precompile app/ lib/

# The HTML shell goes where WebAppController serves it (never cached); everything
# else (hashed assets, icons, manifest) is served straight from public/.
COPY --from=web /web/dist/ public/
RUN mkdir -p app/views/web_app && mv public/index.html app/views/web_app/index.html

# ── Final image ────────────────────────────────────────────
FROM base
COPY --from=build "${BUNDLE_PATH}" "${BUNDLE_PATH}"
COPY --from=build /rails /rails
RUN groupadd --system --gid 1000 rails && \
    useradd rails --uid 1000 --gid 1000 --create-home --shell /bin/bash && \
    mkdir -p log tmp storage && chown -R rails:rails db log storage tmp
USER 1000:1000

ENTRYPOINT ["/rails/bin/docker-entrypoint"]
EXPOSE 3000
CMD ["./bin/rails", "server"]
