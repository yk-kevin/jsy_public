# Proof Prepress Sales Return Plan

## Plan Lifecycle

Status: DONE

Spec Link: `docs/compass/proof-prepress-sales-return/spec.md`

## Scope In

- Record the new return transition in the canonical proof flow docs.
- Add a production API endpoint to return proof requests from prepress to sales preparation.
- Enforce prepress visibility so returned preparation-state requests are hidden and forbidden by direct URL.
- Add API client and proof detail button.
- Run focused frontend/backend verification.

## Scope Out

- No schema migration.
- No historical data migration.
- No browser login automation.

## Prompt Intake

- 2026-05-05: User requested sales/admin return from `制版处理中` to `打样请求准备中`; prepress must not view returned requests.

## Slices

1. Spec And Flow Rule
   Status: DONE
   Modules: `docs/compass/proof-prepress-sales-return`, `docs/flows/quote-to-proof-spec.md`
   Acceptance: Return rule is written before code changes.

2. Backend Transition And Visibility
   Status: DONE
   Modules: `services/tcp-production-api/src/main/java/com/drcoffee/tcperp/production/api/ProductionWorkflowController.java`
   Acceptance: Sales/admin can return from `PLATEMAKING_IN_PROGRESS`; prepress cannot list/open returned requests.

3. Frontend Action
   Status: DONE
   Modules: `packages/api-client/src/index.ts`, `apps/tcp-erp-admin/src/auth/permissions.tsx`, `apps/tcp-erp-admin/src/pages/proofs/ProofDetailPage.tsx`
   Acceptance: Button is visible only for sales/admin roles in `PLATEMAKING_IN_PROGRESS`.

4. Verification
   Status: DONE
   Modules: admin frontend, production backend
   Acceptance: Lint/compile pass and local production API health remains `UP`.

## Verification Log

- 2026-05-05: `PATH="/Applications/Codex.app/Contents/Resources:$PATH" /Applications/Codex.app/Contents/Resources/node /usr/local/lib/node_modules/npm/bin/npm-cli.js --workspace tcp-erp-admin run lint` passed.
- 2026-05-05: `mvn -pl services/tcp-production-api -am -DskipTests compile` passed.
- 2026-05-05: `docker compose -f docker/docker-compose.local.yml run --rm --entrypoint "" tcp-production-api mvn -pl services/tcp-production-api -am -DskipTests package` passed.
- 2026-05-05: Restarted local MySQL and `tcp-production-api` after MySQL exited during restart; `http://localhost:8083/actuator/health` returned `UP`.
- 2026-05-05: Browser click verification was not performed because it would mutate the user's active proof workflow state.

## Risks

- Browser verification may be blocked by an expired local session; if so, code-level verification and health checks are the acceptance signal for this pass.
