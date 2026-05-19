#!/usr/bin/env bash
set -Eeuo pipefail

APP_PORT="${APP_PORT:-3010}"
PROJECT="${PROJECT:-tcp-erp-real}"
OLD_PROJECT="${OLD_PROJECT:-tcp-erp-runtime}"
OLD_RUNTIME_COMPOSE="${OLD_RUNTIME_COMPOSE:-/home/deploy/tcp-erp-runtime/compose.yml}"
RUNTIME_DIR="${RUNTIME_DIR:-/home/deploy/tcp-erp-real-runtime}"
IMAGE_TAG="${IMAGE_TAG:-uploaded-$(date +%Y%m%d%H%M%S)}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

mkdir -p "${RUNTIME_DIR}"

command -v docker >/dev/null

echo "Repo: ${REPO_ROOT}"
echo "Runtime: ${RUNTIME_DIR}"
echo "Project: ${PROJECT}"
echo "Admin frontend port: ${APP_PORT}"

echo "Checking middleware reachability..."
if command -v nc >/dev/null 2>&1; then
  nc -vz 160.16.56.58 3306 || true
  nc -vz 160.16.56.58 9000 || true
else
  echo "nc not found; skipping TCP reachability checks."
fi

cat > "${REPO_ROOT}/docker/nginx-admin-real.conf" <<'NGINX'
server {
  listen 80;
  server_name _;
  root /usr/share/nginx/html;
  index index.html;
  client_max_body_size 100m;

  proxy_http_version 1.1;
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;

  location = /healthz {
    return 200 "ok\n";
  }

  location /api/core/ {
    proxy_pass http://tcp-core-api:3003;
  }

  location /api/quote/ {
    proxy_pass http://tcp-quote-api:3004;
  }

  location /api/production/ {
    proxy_pass http://tcp-production-api:3005;
  }

  location /api/delivery-finance/ {
    proxy_pass http://tcp-delivery-finance-api:3006;
  }

  location /api/platform/ {
    proxy_pass http://tcp-platform-api:3007;
  }

  location /api/files {
    proxy_pass http://tcp-platform-api:3007;
  }

  location /api/sales-imports/ {
    proxy_pass http://tcp-delivery-finance-api:3006;
  }

  location /api/cases/ {
    proxy_pass http://tcp-core-api:3003;
  }

  location / {
    try_files $uri $uri/ /index.html;
  }
}
NGINX

cat > "${REPO_ROOT}/docker/frontend-admin-real.Dockerfile" <<'DOCKER'
FROM node:22 AS build
WORKDIR /workspace
COPY . .
RUN npm ci
RUN npm --workspace tcp-erp-admin run build

FROM nginx:1.27-alpine
COPY docker/nginx-admin-real.conf /etc/nginx/conf.d/default.conf
COPY --from=build /workspace/apps/tcp-erp-admin/dist /usr/share/nginx/html
EXPOSE 80
DOCKER

if [ -f /home/deploy/tcp-erp-runtime/.env ]; then
  cp /home/deploy/tcp-erp-runtime/.env "${RUNTIME_DIR}/.env"
elif [ ! -f "${RUNTIME_DIR}/.env" ]; then
  cat > "${RUNTIME_DIR}/.env" <<'ENV'
TCP_ERP_MYSQL_HOST=160.16.56.58
TCP_ERP_MYSQL_PORT=3306
TCP_ERP_DB_NAME=tcp_erp
TCP_ERP_DB_USERNAME=tcp
TCP_ERP_DB_PASSWORD=tcp_erp_password
ENV
fi

touch "${RUNTIME_DIR}/.env"
if grep -q '^TCP_ERP_MINIO_ENDPOINT=' "${RUNTIME_DIR}/.env"; then
  sed -i 's|^TCP_ERP_MINIO_ENDPOINT=.*|TCP_ERP_MINIO_ENDPOINT=http://minio:9000|' "${RUNTIME_DIR}/.env"
else
  echo 'TCP_ERP_MINIO_ENDPOINT=http://minio:9000' >> "${RUNTIME_DIR}/.env"
fi
if grep -q '^TCP_ERP_MINIO_ACCESS_KEY=' "${RUNTIME_DIR}/.env"; then
  sed -i 's|^TCP_ERP_MINIO_ACCESS_KEY=.*|TCP_ERP_MINIO_ACCESS_KEY=minioadmin|' "${RUNTIME_DIR}/.env"
else
  echo 'TCP_ERP_MINIO_ACCESS_KEY=minioadmin' >> "${RUNTIME_DIR}/.env"
fi
if grep -q '^TCP_ERP_MINIO_SECRET_KEY=' "${RUNTIME_DIR}/.env"; then
  sed -i 's|^TCP_ERP_MINIO_SECRET_KEY=.*|TCP_ERP_MINIO_SECRET_KEY=minioadmin|' "${RUNTIME_DIR}/.env"
else
  echo 'TCP_ERP_MINIO_SECRET_KEY=minioadmin' >> "${RUNTIME_DIR}/.env"
fi
if grep -q '^TCP_ERP_MINIO_BUCKET=' "${RUNTIME_DIR}/.env"; then
  sed -i 's|^TCP_ERP_MINIO_BUCKET=.*|TCP_ERP_MINIO_BUCKET=tcp-erp|' "${RUNTIME_DIR}/.env"
else
  echo 'TCP_ERP_MINIO_BUCKET=tcp-erp' >> "${RUNTIME_DIR}/.env"
fi

if ! grep -q '^TCP_ERP_JWT_SECRET=' "${RUNTIME_DIR}/.env"; then
  if command -v openssl >/dev/null 2>&1; then
    echo "TCP_ERP_JWT_SECRET=$(openssl rand -hex 32)" >> "${RUNTIME_DIR}/.env"
  else
    echo "TCP_ERP_JWT_SECRET=change-me-uploaded-deploy" >> "${RUNTIME_DIR}/.env"
  fi
fi

cat > "${RUNTIME_DIR}/compose.yml" <<YAML
version: "3.9"

services:
  minio:
    image: minio/minio:latest
    restart: unless-stopped
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: \${TCP_ERP_MINIO_ACCESS_KEY:-minioadmin}
      MINIO_ROOT_PASSWORD: \${TCP_ERP_MINIO_SECRET_KEY:-minioadmin}
    volumes:
      - tcp-erp-minio-data:/data

  tcp-core-api:
    image: tcp-erp-core-api:${IMAGE_TAG}
    build:
      context: ${REPO_ROOT}
      dockerfile: docker/backend.Dockerfile
      args:
        SERVICE_MODULE: tcp-core-api
    restart: unless-stopped
    env_file: .env
    environment:
      SERVER_PORT: 3003
      TCP_ERP_DB_URL: jdbc:mysql://\${TCP_ERP_MYSQL_HOST:-160.16.56.58}:\${TCP_ERP_MYSQL_PORT:-3306}/\${TCP_ERP_DB_NAME:-tcp_erp}?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Tokyo
    ports:
      - "3003:3003"

  tcp-quote-api:
    image: tcp-erp-quote-api:${IMAGE_TAG}
    build:
      context: ${REPO_ROOT}
      dockerfile: docker/backend.Dockerfile
      args:
        SERVICE_MODULE: tcp-quote-api
    restart: unless-stopped
    env_file: .env
    environment:
      SERVER_PORT: 3004
      TCP_ERP_DB_URL: jdbc:mysql://\${TCP_ERP_MYSQL_HOST:-160.16.56.58}:\${TCP_ERP_MYSQL_PORT:-3306}/\${TCP_ERP_DB_NAME:-tcp_erp}?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Tokyo
    ports:
      - "3004:3004"

  tcp-production-api:
    image: tcp-erp-production-api:${IMAGE_TAG}
    build:
      context: ${REPO_ROOT}
      dockerfile: docker/backend.Dockerfile
      args:
        SERVICE_MODULE: tcp-production-api
    restart: unless-stopped
    env_file: .env
    environment:
      SERVER_PORT: 3005
      TCP_ERP_DB_URL: jdbc:mysql://\${TCP_ERP_MYSQL_HOST:-160.16.56.58}:\${TCP_ERP_MYSQL_PORT:-3306}/\${TCP_ERP_DB_NAME:-tcp_erp}?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Tokyo
    ports:
      - "3005:3005"

  tcp-delivery-finance-api:
    image: tcp-erp-delivery-finance-api:${IMAGE_TAG}
    build:
      context: ${REPO_ROOT}
      dockerfile: docker/backend.Dockerfile
      args:
        SERVICE_MODULE: tcp-delivery-finance-api
    restart: unless-stopped
    env_file: .env
    environment:
      SERVER_PORT: 3006
      TCP_ERP_DB_URL: jdbc:mysql://\${TCP_ERP_MYSQL_HOST:-160.16.56.58}:\${TCP_ERP_MYSQL_PORT:-3306}/\${TCP_ERP_DB_NAME:-tcp_erp}?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Tokyo
    ports:
      - "3006:3006"

  tcp-platform-api:
    image: tcp-erp-platform-api:${IMAGE_TAG}
    build:
      context: ${REPO_ROOT}
      dockerfile: docker/backend.Dockerfile
      args:
        SERVICE_MODULE: tcp-platform-api
    restart: unless-stopped
    depends_on:
      - minio
    env_file: .env
    environment:
      SERVER_PORT: 3007
      TCP_ERP_DB_URL: jdbc:mysql://\${TCP_ERP_MYSQL_HOST:-160.16.56.58}:\${TCP_ERP_MYSQL_PORT:-3306}/\${TCP_ERP_DB_NAME:-tcp_erp}?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Tokyo
    ports:
      - "3007:3007"

  tcp-erp-admin-real:
    image: tcp-erp-admin-real:${IMAGE_TAG}
    build:
      context: ${REPO_ROOT}
      dockerfile: docker/frontend-admin-real.Dockerfile
    restart: unless-stopped
    depends_on:
      - tcp-core-api
      - tcp-quote-api
      - tcp-production-api
      - tcp-delivery-finance-api
      - tcp-platform-api
    ports:
      - "${APP_PORT}:80"

volumes:
  tcp-erp-minio-data:
YAML

echo "Stopping old backend containers only; keeping old 3008 and 3009 containers untouched."
if [ -f "${OLD_RUNTIME_COMPOSE}" ]; then
  docker compose -p "${OLD_PROJECT}" -f "${OLD_RUNTIME_COMPOSE}" stop \
    tcp-core-api tcp-quote-api tcp-production-api tcp-delivery-finance-api tcp-platform-api || true
  docker compose -p "${OLD_PROJECT}" -f "${OLD_RUNTIME_COMPOSE}" rm -f \
    tcp-core-api tcp-quote-api tcp-production-api tcp-delivery-finance-api tcp-platform-api || true
fi

cd "${RUNTIME_DIR}"
docker compose -p "${PROJECT}" build --parallel
docker compose -p "${PROJECT}" up -d

echo "Waiting for services..."
sleep 10

docker compose -p "${PROJECT}" ps

curl -fsS "http://127.0.0.1:${APP_PORT}/healthz"
echo
curl -fsS "http://127.0.0.1:3007/api/platform/v1/info" || true
echo

echo "DONE"
echo "Real admin frontend: http://160.16.89.206:${APP_PORT}"
echo "Existing mock frontend preserved: http://160.16.89.206:3008"
