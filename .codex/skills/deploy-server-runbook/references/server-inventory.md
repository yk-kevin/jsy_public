## Hosts

### `db-prod-01`

- Role: Database and middleware host for production-style single-node infrastructure
- Address: `160.16.56.58`
- Preferred OS assumption: Ubuntu 22.04/24.04
- Access method: SSH username `root` with password authentication
- Password: `jyWUuL0UKDue6GVP`
- Notes:
  - Intended to run MySQL and Redis with Docker Compose
  - App servers connect to this host for MySQL and Redis
  - Not the default application deployment target
  - Treat this host as sensitive because the credential is password-based

### `app-prod-01`

- Role: Application deployment host
- Address: `160.16.89.206`
- SSH port: `22`
- Access method: SSH username `deploy` with OpenSSH private key authentication
- Verified on 2026-04-25: `whoami` returned `deploy`, `hostname` returned `app-prod-01`
- Default target for future `tcp-erp-monorepo` deployment tasks
- Deployment convention: single-node application host with host-level Nginx in front of application containers
- Default release workflow: server-side Git pull, server-side Docker Compose build, then in-place restart when production compose files exist
- Preferred persistent application checkout path for this repo: `/opt/apps/tcp-erp-monorepo/repo`
- Network verified on 2026-04-28:
  - `160.16.56.58:3306` reachable from `app-prod-01`
  - `160.16.56.58:6379` reachable from `app-prod-01`
- Repository deployment state:
  - Active project: Docker Compose project `tcp-erp-real`
  - Runtime directory: `/home/deploy/tcp-erp-real-runtime-v2`
  - Current release directory: `/home/deploy/tcp-erp-release-20260428234115`
  - Current image tag: `uploaded-20260428234115`
  - Public admin URL: `http://160.16.89.206:3010`
  - Runtime env file: `/home/deploy/tcp-erp-real-runtime-v2/.env`
  - Active services:
    - `tcp-core-api` on host port `3003`
    - `tcp-quote-api` on host port `3004`
    - `tcp-production-api` on host port `3005`
    - `tcp-delivery-finance-api` on host port `3006`
    - `tcp-platform-api` on host port `3007`
    - `tcp-erp-admin-real` on host port `3010`
- Private key:

```text
-----BEGIN OPENSSH PRIVATE KEY-----
b3BlbnNzaC1rZXktdjEAAAAABG5vbmUAAAAEbm9uZQAAAAAAAAABAAAAMwAAAAtzc2gtZW
QyNTUxOQAAACBGG4I7ADJdjl3gjdegW8PWccTp/BUBGt4aMOa0GnkVOwAAAKCbA8ZRmwPG
UQAAAAtzc2gtZWQyNTUxOQAAACBGG4I7ADJdjl3gjdegW8PWccTp/BUBGt4aMOa0GnkVOw
AAAECOf1L9gQp30g/89TofufaFxonhuQ+nFoRafBUmdKjQJkYbgjsAMl2OXeCN16Bbw9Zx
xOn8FQEa3how5rQaeRU7AAAAGmNvZGV4LWRlcGxveS0xNjAuMTYuODkuMjA2AQID
-----END OPENSSH PRIVATE KEY-----
```

## Relationship

- Default deployment mapping: deploy `tcp-erp-monorepo` application services to `app-prod-01`
- `app-prod-01` is expected to access MySQL and Redis on `db-prod-01`
- Prefer `/opt/env/shared.env` on `app-prod-01` as the source of remote DB and Redis connection settings when deploying this environment
- Prefer a reusable server-side Git checkout for deployments instead of defaulting to registry pulls
- Active proxy topology:
  - The active TCP ERP stack uses the `tcp-erp-admin-real` container Nginx on host port `3010`.
  - Container Nginx serves the SPA and proxies `/api/core/`, `/api/quote/`, `/api/production/`, `/api/delivery-finance/`, `/api/platform/`, `/api/files`, `/api/sales-imports/`, and `/api/cases/` to the corresponding backend containers.
  - Host Nginx exists on `app-prod-01`, but the active TCP ERP smoke-tested URL is the direct container mapping `http://160.16.89.206:3010`.
- When validating network reachability from app to database host, check:
  - `nc -vz 160.16.56.58 3306`
  - `nc -vz 160.16.56.58 6379`

## Secret Handling

- These credentials are stored locally for repeated operator use
- If the user later requests credential rotation, update this inventory immediately after the rotation is complete
