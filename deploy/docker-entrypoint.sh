#!/bin/sh
# =============================================================================
#  HRM ERP — application image entrypoint
#
#  Shared by every service that runs this image:
#    api       php-fpm -F                 -> wait for DB, prepare, serve
#    scheduler php artisan schedule:work  -> wait for DB, run the schedule
#
#  It never runs migrations or seeds: the fleet owns those steps
#  (php artisan migrate --force / db:seed --force) and RUN_MIGRATIONS=false.
#  It also never writes config/route caches: the application is configured at
#  runtime through env vars, and routes/api.php uses closures (route:cache
#  refuses them).
# =============================================================================
set -eu

log() { printf 'hrm-entrypoint: %s\n' "$*" >&2; }

# -----------------------------------------------------------------------------
#  APP_KEY
#
#  Laravel needs exactly 32 bytes (or "base64:" + 32 bytes). The fleet
#  provisioner generates APP_KEY as "base64:" + 32 random bytes, which is
#  already valid; manual runs sometimes pass 64 hex characters or a random
#  string, which Laravel rejects with "Unsupported cipher or incorrect key
#  length". Derive a stable, valid key from whatever was injected; the value
#  is deterministic so sessions/cookies stay valid across container
#  recreations.
# -----------------------------------------------------------------------------
normalize_app_key() {
  php -r '
$key = getenv("APP_KEY");
if ($key === false || $key === "") {
    fwrite(STDERR, "APP_KEY is empty\n");
    exit(1);
}
if (strncmp($key, "base64:", 7) === 0) {
    $raw = base64_decode(substr($key, 7), true);
    if ($raw !== false && strlen($raw) === 32) {
        echo $key;
        exit(0);
    }
} elseif (strlen($key) === 32) {
    echo $key;
    exit(0);
}
echo "base64:" . base64_encode(hash("sha256", $key, true));
'
}

if [ -z "${APP_KEY:-}" ]; then
  log "APP_KEY is required (deploy/.env or the fleet-injected value)"
  exit 1
fi

if ! normalized_key="$(normalize_app_key)"; then
  log "APP_KEY could not be normalised - refusing to start"
  exit 1
fi
if [ "$normalized_key" != "$APP_KEY" ]; then
  log "APP_KEY is not a valid Laravel key; derived a stable base64 key from the injected value"
fi
APP_KEY="$normalized_key"
export APP_KEY

# -----------------------------------------------------------------------------
#  JWT_SECRET (tymon/jwt-auth, HS256)
#
#  Any non-empty string is a valid HMAC secret; the fleet injects a generated
#  one. When it is missing (manual/local run) derive a stable secret from
#  APP_KEY so login keeps working instead of failing at token issue.
# -----------------------------------------------------------------------------
if [ -z "${JWT_SECRET:-}" ]; then
  JWT_SECRET="$(php -r 'echo hash("sha256", getenv("APP_KEY") ?: "");')"
  export JWT_SECRET
  log "JWT_SECRET was empty; derived a stable secret from APP_KEY"
fi

# -----------------------------------------------------------------------------
#  Database probes (plain PDO, no framework bootstrap needed)
# -----------------------------------------------------------------------------
db_ready() {
  php -r '
$driver = getenv("DB_CONNECTION") ?: "mysql";
$host   = getenv("DB_HOST") ?: "fleet-mysql";
$port   = getenv("DB_PORT") ?: "3306";
$name   = getenv("DB_DATABASE") ?: "";
$dsn    = ($driver === "pgsql" ? "pgsql:" : "mysql:") . "host={$host};port={$port};dbname={$name}";
try {
    new PDO($dsn, (string) getenv("DB_USERNAME"), (string) getenv("DB_PASSWORD"), [PDO::ATTR_TIMEOUT => 3]);
    exit(0);
} catch (Throwable $e) {
    exit(1);
}
' 2>/dev/null
}

# wait_for <probe> <max-attempts> <label>
wait_for() {
  fn="$1"
  attempts="$2"
  label="$3"
  n=0
  while [ "$n" -lt "$attempts" ]; do
    if "$fn"; then
      if [ "$n" -gt 0 ]; then
        log "$label is ready (after $((n * 2))s)"
      fi
      return 0
    fi
    n=$((n + 1))
    if [ "$n" -eq 1 ] || [ $((n % 10)) -eq 0 ]; then
      log "waiting for $label (${n}/${attempts})"
    fi
    sleep 2
  done
  return 1
}

# -----------------------------------------------------------------------------
#  Laravel housekeeping (never migrations)
# -----------------------------------------------------------------------------
prepare_application() {
  # bootstrap/cache/packages.php is not baked into the image (the build context
  # excludes bootstrap/cache); regenerate it so the first request is not slower
  # and the package providers/manifest are present.
  php artisan package:discover --no-interaction >/dev/null 2>&1 \
    || log "package:discover failed - continuing"

  # public/storage -> storage/app/public (idempotent, best effort).
  php artisan storage:link --no-interaction >/dev/null 2>&1 || true

  # The writable trees live on the shared volumes; make sure they exist even
  # when a volume was created empty by an older deployment.
  mkdir -p \
    storage/framework/cache/data \
    storage/framework/sessions \
    storage/framework/views \
    storage/logs \
    storage/app/public \
    public/images 2>/dev/null || true
}

# -----------------------------------------------------------------------------
#  Role dispatch
# -----------------------------------------------------------------------------
case "${1:-}" in
  php-fpm*)
    role="fpm"
    ;;
  php)
    role="cli"
    ;;
  *)
    role="exec"
    ;;
esac

db_ok=1
if [ "$role" != "exec" ]; then
  if ! wait_for db_ready 60 "database ${DB_HOST:-fleet-mysql}:${DB_PORT:-3306}/${DB_DATABASE:-?}"; then
    # Do not crash: keep the container up so /api/health, logs and the fleet UI
    # stay observable. Login/API calls will fail until the database is up.
    log "database is not reachable yet - starting anyway"
    db_ok=0
  fi
fi

if [ "$role" = "fpm" ]; then
  prepare_application
fi

if [ "$role" = "cli" ]; then
  php artisan package:discover --no-interaction >/dev/null 2>&1 || true
fi

if [ "${RUN_MIGRATIONS:-false}" = "true" ] && [ "$role" != "exec" ]; then
  # The fleet owns migrate/seed (php artisan migrate --force). Honour nothing
  # here on purpose: a container start must never race the provisioner.
  log "RUN_MIGRATIONS=true ignored: migrations are owned by the fleet (deploy/README.md)"
fi

if [ "$role" != "exec" ] && [ -n "${HRM_PRINT_RUNTIME:-}" ]; then
  log "APP_ENV=${APP_ENV:-} APP_DEBUG=${APP_DEBUG:-} DB_HOST=${DB_HOST:-} image=$(cat .hrm-image-sha 2>/dev/null || echo unknown)"
fi

exec "$@"
