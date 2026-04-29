#!/usr/bin/env bash
set -euo pipefail

ARCHIVE="${1:-/tmp/tcp-erp-monorepo-deploy.tar.gz}"
DEPLOY_ID="${DEPLOY_ID:-$(date +%Y%m%d%H%M%S)}"
BUILD_DIR="${BUILD_DIR:-/tmp/tcp-erp-build-${DEPLOY_ID}}"
RUNTIME_DIR="${RUNTIME_DIR:-/home/deploy/tcp-erp-runtime}"
COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-tcp-erp-real}"

TCP_ERP_DB_NAME="${TCP_ERP_DB_NAME:-tcp_erp}"
TCP_ERP_DB_USERNAME="${TCP_ERP_DB_USERNAME:-tcp}"
TCP_ERP_DB_PASSWORD="${TCP_ERP_DB_PASSWORD:-tcp_erp_password}"
TCP_ERP_MYSQL_HOST="${TCP_ERP_MYSQL_HOST:-160.16.56.58}"
TCP_ERP_MYSQL_PORT="${TCP_ERP_MYSQL_PORT:-3306}"

log() {
  printf '[tcp-erp-deploy:%s] %s\n' "$DEPLOY_ID" "$*"
}

cleanup_source() {
  log "cleanup temporary source"
  rm -rf "$BUILD_DIR" /home/deploy/tcp-erp-monorepo
  rm -f "$ARCHIVE"
}

trap cleanup_source EXIT

require_command() {
  if ! command -v "$1" >/dev/null 2>&1; then
    printf 'Required command not found: %s\n' "$1" >&2
    exit 1
  fi
}

extract_archive() {
  if [ ! -f "$ARCHIVE" ]; then
    printf 'Archive not found: %s\n' "$ARCHIVE" >&2
    exit 1
  fi

  log "extract archive to ${BUILD_DIR}"
  rm -rf "$BUILD_DIR" /home/deploy/tcp-erp-monorepo
  mkdir -p "$BUILD_DIR"
  tar -xzf "$ARCHIVE" -C "$BUILD_DIR"
}

build_images() {
  cd "$BUILD_DIR"

  log "build backend images"
  docker build -f docker/backend.Dockerfile --build-arg SERVICE_MODULE=tcp-core-api \
    -t "tcp-erp-core-api:${DEPLOY_ID}" -t tcp-erp-core-api:latest .
  docker build -f docker/backend.Dockerfile --build-arg SERVICE_MODULE=tcp-quote-api \
    -t "tcp-erp-quote-api:${DEPLOY_ID}" -t tcp-erp-quote-api:latest .
  docker build -f docker/backend.Dockerfile --build-arg SERVICE_MODULE=tcp-production-api \
    -t "tcp-erp-production-api:${DEPLOY_ID}" -t tcp-erp-production-api:latest .
  docker build -f docker/backend.Dockerfile --build-arg SERVICE_MODULE=tcp-delivery-finance-api \
    -t "tcp-erp-delivery-finance-api:${DEPLOY_ID}" -t tcp-erp-delivery-finance-api:latest .
  docker build -f docker/backend.Dockerfile --build-arg SERVICE_MODULE=tcp-platform-api \
    -t "tcp-erp-platform-api:${DEPLOY_ID}" -t tcp-erp-platform-api:latest .

  log "build frontend images"
  docker build -f docker/frontend.Dockerfile \
    --build-arg APP_NAME=tcp-erp-admin \
    --build-arg APP_PATH=tcp-erp-admin \
    -t "tcp-erp-admin:${DEPLOY_ID}" -t tcp-erp-admin:latest .
  docker build -f docker/frontend.Dockerfile \
    --build-arg APP_NAME=tcp-erp-mobile \
    --build-arg APP_PATH=tcp-erp-mobile \
    -t "tcp-erp-mobile:${DEPLOY_ID}" -t tcp-erp-mobile:latest .
}

write_runtime_config() {
  log "write runtime config to ${RUNTIME_DIR}"
  mkdir -p "$RUNTIME_DIR"
  if [ ! -w "$RUNTIME_DIR" ]; then
    printf 'Runtime directory is not writable: %s\n' "$RUNTIME_DIR" >&2
    printf 'Fix ownership first, for example: sudo chown -R $(id -un):$(id -gn) %s\n' "$RUNTIME_DIR" >&2
    exit 1
  fi
  cp "$BUILD_DIR/docker/docker-compose.remote.yml" "$RUNTIME_DIR/compose.yml"
  cp "$BUILD_DIR/docker/nginx-spa.conf" "$RUNTIME_DIR/nginx-spa.conf"

  cat >"$RUNTIME_DIR/.env" <<ENV
TCP_ERP_IMAGE_TAG=${DEPLOY_ID}
TCP_ERP_MYSQL_HOST=${TCP_ERP_MYSQL_HOST}
TCP_ERP_MYSQL_PORT=${TCP_ERP_MYSQL_PORT}
TCP_ERP_DB_NAME=${TCP_ERP_DB_NAME}
TCP_ERP_DB_USERNAME=${TCP_ERP_DB_USERNAME}
TCP_ERP_DB_PASSWORD=${TCP_ERP_DB_PASSWORD}
ENV
}

start_services() {
  log "start services"
  cd "$RUNTIME_DIR"
  docker compose --env-file .env -f compose.yml -p "$COMPOSE_PROJECT_NAME" down --remove-orphans
  docker compose --env-file .env -f compose.yml -p "$COMPOSE_PROJECT_NAME" up -d --force-recreate
}

verify_services() {
  log "verify backend health"
  for port in 3003 3004 3005 3006 3007; do
    ok=0
    for _ in $(seq 1 60); do
      if curl -fsS "http://127.0.0.1:${port}/actuator/health" >/dev/null; then
        ok=1
        break
      fi
      sleep 5
    done
      if [ "$ok" -ne 1 ]; then
      log "health check failed on port ${port}"
      docker compose --env-file "$RUNTIME_DIR/.env" -f "$RUNTIME_DIR/compose.yml" -p "$COMPOSE_PROJECT_NAME" ps
      exit 1
    fi
    log "port ${port} healthy"
  done

  log "verify frontend pages"
  for port in 3008 3010; do
    ok=0
    for _ in $(seq 1 30); do
      if curl -fsS "http://127.0.0.1:${port}/" >/dev/null; then
        ok=1
        break
      fi
      sleep 2
    done
    if [ "$ok" -ne 1 ]; then
      log "frontend check failed on port ${port}"
      docker compose --env-file "$RUNTIME_DIR/.env" -f "$RUNTIME_DIR/compose.yml" -p "$COMPOSE_PROJECT_NAME" ps
      exit 1
    fi
    log "port ${port} serving"
  done
}

confirm_source_removed() {
  cleanup_source
  if [ -e "$BUILD_DIR" ] || [ -e /home/deploy/tcp-erp-monorepo ] || [ -e "$ARCHIVE" ]; then
    printf 'Source cleanup failed\n' >&2
    exit 1
  fi
  log "source archive and temporary source removed from remote host"
}

main() {
  require_command docker
  require_command curl
  require_command tar

  extract_archive
  build_images
  write_runtime_config
  start_services
  verify_services
  confirm_source_removed

  log "deployment complete"
  log "admin: http://160.16.89.206:3010/"
  log "mobile: http://160.16.89.206:3008/"
}

main "$@"
