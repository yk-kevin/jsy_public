## Connection Rules

- Unless the user explicitly overrides the target, deploy `tcp-erp-monorepo` to `app-prod-01` at `160.16.89.206`.
- For `app-prod-01` from Windows PowerShell, use:

```powershell
powershell -ExecutionPolicy Bypass -File ".codex\skills\deploy-server-runbook\scripts\connect-saved-host.ps1" -Target app-prod-01 -RemoteCommand "whoami && hostname"
```

- Do not paste stored secrets into chat unless the user explicitly asks for them.

## Deployment Defaults

- Default application host: `app-prod-01` (`160.16.89.206`).
- Default database host: `160.16.56.58:3306`.
- Upload/extract path for each deployment: `/opt/apps/tcp-erp-monorepo/repo`.
- Runtime directory: `/home/deploy/tcp-erp-real-runtime-v2`.
- Docker Compose project: `tcp-erp-real`.
- Admin frontend host port: `3010`.
- Mobile frontend host port: `3008`.
- Backend host ports:
  - `tcp-core-api`: `3003`
  - `tcp-quote-api`: `3004`
  - `tcp-production-api`: `3005`
  - `tcp-delivery-finance-api`: `3006`
  - `tcp-platform-api`: `3007`
- Build and deploy from the current local code package. Do not deploy by server-side Git pull, old release directories, single-file scp, or container patching.
- Every image built in one deployment must use the same tag. The tag must identify the uploaded local package, for example `local-upload-YYYYMMDDHHMMSS` or `local-upload-YYYYMMDDHHMMSS-<archive_sha_short>`.

## Required Release Flow

1. Build or package the current local workspace as a complete archive. Include `apps/`, `services/`, `packages/`, `docker/`, `scripts/`, `pom.xml`, `package.json`, `package-lock.json`, and all Flyway migrations.
2. Upload the archive to `app-prod-01`, normally under `/tmp/tcp-erp-monorepo-<tag>.tar.gz`.
3. On `app-prod-01`, remove and recreate `/opt/apps/tcp-erp-monorepo/repo`, then extract the uploaded archive there.
   - Before any `rm -rf`, verify the resolved target is exactly `/opt/apps/tcp-erp-monorepo/repo`.
   - Always remove `/opt/apps/tcp-erp-monorepo/repo` at the end of the deployment attempt, whether success or failure.
4. Verify the extracted package before changing running services:
   - `docker/docker-compose.remote.yml` exists.
   - `docker/nginx-spa.conf` exists.
   - the latest migration in `services/tcp-common-spring/src/main/resources/db/migration` matches the local package expectation.
   - admin frontend source/build inputs exist.
5. Build new images on the server from `/opt/apps/tcp-erp-monorepo/repo` and tag every image with the current deployment tag:
   - `tcp-erp-core-api:<tag>`
   - `tcp-erp-quote-api:<tag>`
   - `tcp-erp-production-api:<tag>`
   - `tcp-erp-delivery-finance-api:<tag>`
   - `tcp-erp-platform-api:<tag>`
   - `tcp-erp-admin:<tag>`
   - `tcp-erp-mobile:<tag>`
6. Only after all builds succeed, stop the currently deployed `tcp-erp-real` services for the ports being deployed.
7. Run SQL only from the uploaded package:
   - Prefer Flyway migrations embedded in the service startup.
   - If an explicit deployment SQL script is required, it must live in the uploaded package and be named/reviewed before execution.
   - Do not hand-write ad hoc production SQL in the terminal.
8. Preserve required runtime secrets from the existing runtime `.env` or another approved secret source.
9. Remove and recreate `/home/deploy/tcp-erp-real-runtime-v2`.
   - Before any `rm -rf`, verify the resolved target is exactly `/home/deploy/tcp-erp-real-runtime-v2`.
   - Copy `docker/docker-compose.remote.yml` from the uploaded package to `compose.yml`.
   - Copy `docker/nginx-spa.conf` from the uploaded package to `nginx-spa.conf`.
   - Write a fresh `.env` that sets `TCP_ERP_IMAGE_TAG=<tag>` and the database connection values.
10. Start services with:

```bash
docker compose --env-file .env -f compose.yml -p tcp-erp-real up -d --force-recreate
```

11. Validate:
   - `docker compose --env-file .env -f compose.yml -p tcp-erp-real ps`
   - every TCP ERP container image tag equals the current deployment tag
   - backend health checks pass on `3003`, `3004`, `3005`, `3006`, `3007`
   - frontend pages serve on `3010` and `3008`
   - `tcp-quote-api`/backend logs show Flyway validated the expected number of migrations and schema is up to date
   - `3010` `index.html` references the bundle produced by this deployment
   - app-to-database connectivity works against `160.16.56.58:3306`
12. Remove `/opt/apps/tcp-erp-monorepo/repo` regardless of success or failure.

## Safety Rules

- Do not delete the runtime directory before the new upload has been extracted and all required images have built successfully.
- Do not leave `/opt/apps/tcp-erp-monorepo/repo` on the server after a deployment attempt.
- Do not use a stale shell `TCP_ERP_IMAGE_TAG` value. When running Compose, unset conflicting shell variables or explicitly verify `docker compose --env-file .env -f compose.yml -p tcp-erp-real config` shows the new tag.
- Do not deploy partial code changes, single files, or images built from old release directories.
- Do not hand-edit production business tables to repair UI state.
- If any build, SQL, startup, or validation step fails, stop and report exactly which step failed; do not improvise a different deployment method.

## Network Checks

From `app-prod-01`, validate database/middleware reachability when relevant:

```bash
nc -vz 160.16.56.58 3306
nc -vz 160.16.56.58 6379
```
