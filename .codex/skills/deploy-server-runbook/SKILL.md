---
name: deploy-server-runbook
description: Persistent deployment runbook for tcp-erp-monorepo and this user's known single-host remote servers, SSH methods, and production operating conventions. Use when Codex needs to deploy this repository, SSH into the saved hosts, verify connectivity, troubleshoot Docker Compose workloads, or operate the app/database servers without re-asking for host, port, username, password, or private key details. Default tcp-erp-monorepo application deployment requests to host 160.16.89.206 unless the user explicitly says otherwise.
---

# Deploy Server Runbook

## Quick Start

- Read [references/server-inventory.md](references/server-inventory.md) for the saved hosts, roles, and credentials.
- Read [references/deployment-workflow.md](references/deployment-workflow.md) before production changes or connectivity checks.
- Use [scripts/connect-saved-host.sh](scripts/connect-saved-host.sh) for saved key-based SSH access from macOS/Linux environments.
- Use [scripts/connect-saved-host.ps1](scripts/connect-saved-host.ps1) only when working from a Windows PowerShell environment.
- Treat `app-prod-01` (`160.16.89.206`) as the default application deployment target.
- Treat local-code archive upload plus server-side build-and-release as the only default deployment model for `tcp-erp-monorepo`.
- Treat `/opt/apps/tcp-erp-monorepo/repo` as a temporary upload/extract path. Remove it before each upload and remove it again after every deployment attempt, whether success or failure.
- Treat `/home/deploy/tcp-erp-real-runtime-v2` as the runtime directory. Recreate it only after the current upload has been extracted, new images have built successfully, and the relevant services have been stopped.
- Prefer non-destructive checks first: identity, hostname, Docker status, logs, health checks, and port reachability.

## Workflow

1. Identify which saved host or host pair the request targets.
2. Load the matching connection method from `references/server-inventory.md`.
3. For app deployment work, verify the app host and, when relevant, its connectivity to the database/middleware host.
4. For `tcp-erp-monorepo` releases, upload the current local code package to `app-prod-01`, extract it to `/opt/apps/tcp-erp-monorepo/repo`, build new images from that exact upload, stop the services being deployed, run SQL/migrations from that exact upload, recreate `/home/deploy/tcp-erp-real-runtime-v2` from the uploaded package, then start Docker Compose project `tcp-erp-real`.
5. Before modifying production state, state the intended action briefly in commentary and then execute.
6. After changes, verify service health and report the outcome concisely.

## Guardrails

- Treat the saved credentials as sensitive local secrets. Do not echo them back to the user unless explicitly asked.
- Do not assume unknown hosts belong to this runbook. Ask only when the task targets a server not listed in the inventory.
- Do not open MySQL or Redis to the public internet. Prefer private networking or source-IP allowlists.
- Distinguish clearly between SSH auth failures, TCP reachability failures, host key issues, and service-level failures.
- For password-auth hosts, prefer one-off operator commands unless the user asks to migrate them to key-based access.
- Never deploy by scp'ing individual source files, patching files inside a running container, or rebuilding only from an old server-side release directory.
- Never hand-edit production business tables to make a page look correct. SQL changes must come from the uploaded package's migrations or an explicit reviewed deployment SQL script in that package.

## Resources

### scripts/
- `connect-saved-host.sh`: Run a command against a saved key-based host alias from macOS/Linux.
- `connect-saved-host.ps1`: Run a command against a saved key-based host alias from Windows PowerShell.

### references/
- `server-inventory.md`: Human-readable host inventory and credentials.
- `server-inventory.json`: Structured host inventory for scripts.
- `deployment-workflow.md`: Connection patterns, verification steps, and production conventions.
