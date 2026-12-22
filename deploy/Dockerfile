# syntax=docker/dockerfile:1
# =============================================================================
#  HRM ERP — production images (Laravel 8 + React/Vite 5, PHP 8.3)
#
#  Build context is the REPOSITORY ROOT (hrm/), not this directory:
#      docker build -f deploy/Dockerfile --target app -t hrm/app:latest .
#      docker build -f deploy/Dockerfile --target web -t hrm/web:latest .
#  (docker compose does this for you — see deploy/docker-compose.yml)
#
#  Layout of the monorepo:
#      backend/    Laravel 8.75 API + Blade pages (composer.json, public/)
#      frontend/   React 18 + Vite 5 single-page app (package.json)
#
#  Stages
#    spa     node:20            -> npm ci + vite build (frontend/dist)
#    vendor  php:8.3-cli        -> composer install --no-dev --optimize-autoloader
#    app     php:8.3-fpm        -> runtime image for api + scheduler
#    web     nginx:alpine       -> nginx edge: SPA at /, Laravel at /api + device routes
#
#  The app image is reused unchanged by the `api` and `scheduler` services;
#  only the command differs. The web image is built from the same Dockerfile so
#  the SPA bundle and the Laravel public tree are always byte-identical to the
#  running PHP container.
# =============================================================================

ARG PHP_VERSION=8.3
ARG NODE_IMAGE=node:20-alpine
ARG NGINX_IMAGE=nginx:1.27-alpine

# -----------------------------------------------------------------------------
# 1. Single-page app (Vite -> frontend/dist)
# -----------------------------------------------------------------------------
FROM ${NODE_IMAGE} AS spa

WORKDIR /app

# Vite inlines these at build time. The SPA is served from the same origin as
# the API, so the default is the public hostname; a relative value would work
# too, but an absolute host keeps the bundle usable when opened from a
# different path. Override with --build-arg for other environments.
ARG VITE_BACKEND_URL=https://hrm.ciphercall.dev
ARG VITE_ATTENDANCE_API_URL=https://attendance.ciphercall.dev
ARG VITE_GOOGLE_MAPS_API_KEY=
ARG VITE_GOOGLE_MAPS_MAP_ID=
ARG VITE_PCNS_ENABLED=true
ENV VITE_BACKEND_URL=$VITE_BACKEND_URL \
    VITE_ATTENDANCE_API_URL=$VITE_ATTENDANCE_API_URL \
    VITE_GOOGLE_MAPS_API_KEY=$VITE_GOOGLE_MAPS_API_KEY \
    VITE_GOOGLE_MAPS_MAP_ID=$VITE_GOOGLE_MAPS_MAP_ID \
    VITE_PCNS_ENABLED=$VITE_PCNS_ENABLED \
    npm_config_audit=false \
    npm_config_fund=false

# package-lock.json is in sync with package.json, so `npm ci` is reproducible.
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY frontend/ ./
RUN npm run build \
    && test -f dist/index.html \
    && test -d dist/assets

# -----------------------------------------------------------------------------
# 2. PHP dependencies (no dev packages, optimised autoloader)
# -----------------------------------------------------------------------------
FROM php:${PHP_VERSION}-cli-bookworm AS vendor

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# composer.lock needs ext-gd (Intervention Image / PhpSpreadsheet), ext-zip
# (Maatwebsite Excel / PhpSpreadsheet), ext-intl (Laravel validation/formatting)
# and ext-bcmath (framework helpers). mbstring/dom/xml/fileinfo/curl/openssl are
# compiled into the official base image.
RUN set -eux; \
    apt-get update; \
    apt-get install -y --no-install-recommends \
        git unzip libzip-dev libicu-dev \
        libpng-dev libjpeg62-turbo-dev libfreetype6-dev libwebp-dev; \
    docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp; \
    docker-php-ext-install -j"$(nproc)" gd zip intl bcmath; \
    apt-get clean; \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY backend/composer.json backend/composer.lock ./
RUN composer install \
        --no-dev \
        --no-scripts \
        --no-interaction \
        --no-progress \
        --prefer-dist \
        --optimize-autoloader \
        --ignore-platform-req=php

# Full backend source (respects the repository .dockerignore).
COPY backend/ ./

# Re-dump the autoloader against the real sources so the PSR-4 classmap covers
# app/ and database/ (composer's optimized map is built from what is on disk).
RUN composer dump-autoload --no-dev --optimize --no-scripts \
    && rm -rf bootstrap/cache/*.php

# -----------------------------------------------------------------------------
# 3. Runtime: PHP-FPM application image (api / scheduler)
# -----------------------------------------------------------------------------
FROM php:${PHP_VERSION}-fpm-bookworm AS app

ARG GIT_SHA=unknown
LABEL org.opencontainers.image.title="hrm/app" \
      org.opencontainers.image.description="HRM ERP API (Laravel 8 + PHP 8.3)" \
      org.opencontainers.image.revision="${GIT_SHA}"

# Runtime PHP extensions:
#   pdo_mysql  shared fleet MySQL
#   gd         employee photos, report/letterhead images (Intervention Image)
#   zip        spreadsheet import/export (Maatwebsite Excel)
#   intl       Laravel validation / number formatting
#   bcmath     framework + payroll helpers
#   exif       image orientation on uploaded photos
#   opcache    production opcode cache
#   pcntl/posix scheduler signals
RUN set -eux; \
    apt-get update; \
    apt-get install -y --no-install-recommends \
        libzip-dev libicu-dev \
        libpng-dev libjpeg62-turbo-dev libfreetype6-dev libwebp-dev; \
    docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp; \
    docker-php-ext-install -j"$(nproc)" \
        pdo_mysql gd zip intl bcmath exif opcache pcntl posix; \
    apt-get clean; \
    rm -rf /var/lib/apt/lists/*

COPY deploy/php.ini /usr/local/etc/php/conf.d/99-hrm.ini
COPY deploy/php-fpm.conf /usr/local/etc/php-fpm.d/zz-hrm.conf

WORKDIR /var/www/html

# --chown avoids a second ~300 MB layer that a recursive chown would create.
COPY --from=vendor --chown=www-data:www-data /app /var/www/html

# Laravel needs these at runtime. config/ and public/ come from the build; the
# writable trees are storage/ (framework + uploads) and bootstrap/cache/.
RUN set -eux; \
    mkdir -p \
        bootstrap/cache \
        storage/app/public \
        storage/app/private \
        storage/framework/cache/data \
        storage/framework/sessions \
        storage/framework/views \
        storage/logs \
        public/images; \
    chown -R www-data:www-data bootstrap storage public/images; \
    printf '%s\n' "${GIT_SHA}" > .hrm-image-sha; \
    chown www-data:www-data .hrm-image-sha

COPY deploy/docker-entrypoint.sh /usr/local/bin/hrm-entrypoint.sh
RUN set -eux; \
    sed -i 's/\r$//' /usr/local/bin/hrm-entrypoint.sh; \
    chmod 0755 /usr/local/bin/hrm-entrypoint.sh

ENV APP_ENV=production \
    APP_DEBUG=false \
    LOG_CHANNEL=stderr

# Unprivileged runtime. php-fpm binds :9000 without root; the fpm master logs a
# harmless "user directive is ignored" notice because we start it as www-data.
USER www-data

EXPOSE 9000

ENTRYPOINT ["/usr/local/bin/hrm-entrypoint.sh"]
CMD ["php-fpm", "-F"]

# -----------------------------------------------------------------------------
# 4. Runtime: nginx edge (SPA + static files + fastcgi to app:9000)
# -----------------------------------------------------------------------------
FROM ${NGINX_IMAGE} AS web

ARG GIT_SHA=unknown
LABEL org.opencontainers.image.title="hrm/web" \
      org.opencontainers.image.description="nginx edge for HRM ERP (SPA + API)" \
      org.opencontainers.image.revision="${GIT_SHA}"

COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf

# Same public/ tree as the app image: index.php (never served as source),
# /images uploads + seed photos, /css + /js mix assets, /location JSON.
COPY --from=app /var/www/html/public /var/www/html/public

# Vite output (single-page app) served at "/" with history fallback.
COPY --from=spa /app/dist /var/www/html/spa

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
