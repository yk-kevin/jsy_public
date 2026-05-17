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
- Deployment convention: single-node application host running Docker Compose project `tcp-erp-real`
- Default release workflow: upload the current local code archive, extract it to `/opt/apps/tcp-erp-monorepo/repo`, build all images on the server from that exact upload, stop the services being deployed, run package-provided SQL/migrations, recreate `/home/deploy/tcp-erp-real-runtime-v2` from that upload, then start Docker Compose project `tcp-erp-real`
- Upload/extract path for this repo: `/opt/apps/tcp-erp-monorepo/repo`
  - This path is temporary, not a persistent checkout.
  - Remove it before each upload.
  - Remove it again after every deployment attempt, whether success or failure.
- Network verified on 2026-04-28:
  - `160.16.56.58:3306` reachable from `app-prod-01`
  - `160.16.56.58:6379` reachable from `app-prod-01`
- Repository deployment state:
  - Active project: Docker Compose project `tcp-erp-real`
  - Runtime directory: `/home/deploy/tcp-erp-real-runtime-v2`
  - Current release directory: none; deployed from temporary upload cleaned after release
  - Current image tag: `local-upload-20260517143803-cd35a7f4`
  - Public admin URL: `http://160.16.89.206`
  - Runtime env file: `/home/deploy/tcp-erp-real-runtime-v2/.env`
  - Active services:
    - `tcp-core-api` on host port `3003`
    - `tcp-quote-api` on host port `3004`
    - `tcp-production-api` on host port `3005`
    - `tcp-delivery-finance-api` on host port `3006`
    - `tcp-platform-api` on host port `3007`
    - `tcp-erp-admin` on host port `3000`
    - `tcp-erp-mobile` on host port `3008`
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
- Preserve database credentials from the existing runtime `.env` or another explicitly approved secret source when recreating runtime files.
- Do not use a reusable server-side Git checkout for this repo by default; the default deployment source is the current local code archive uploaded for that deployment.
- Active proxy topology:
  - The active TCP ERP stack uses the `tcp-erp-admin` container Nginx on host port `3000`; host Nginx exposes it through `http://160.16.89.206` without an explicit port.
  - The mobile frontend uses the `tcp-erp-mobile` container Nginx on host port `3008`.
  - Container Nginx serves the SPA and proxies `/api/core/`, `/api/quote/`, `/api/production/`, `/api/delivery-finance/`, `/api/platform/`, `/api/files`, `/api/sales-imports/`, and `/api/cases/` to the corresponding backend containers.
  - Host Nginx exists on `app-prod-01`; the active TCP ERP smoke-tested URL is `http://160.16.89.206`.
- When validating network reachability from app to database host, check:
  - `nc -vz 160.16.56.58 3306`
  - `nc -vz 160.16.56.58 6379`

## Secret Handling

- These credentials are stored locally for repeated operator use
- If the user later requests credential rotation, update this inventory immediately after the rotation is complete
