# Proof Request Current Quote Quantity Plan

## Plan Lifecycle

Status: DONE

Spec Link: `docs/compass/proof-request-current-quote-quantity/spec.md`

## Scope In

- Inspect proof request creation and detail display.
- Change backend source priority for proof planned quantity.
- Repair the local demo proof request row.
- Verify compile and browser display.

## Scope Out

- No historical migration.
- No UI redesign.

## Prompt Intake

- 2026-05-05: User reported proof request detail still uses `1000` instead of latest quote round candidate `1100`.

## Slices

1. Spec And Diagnosis
   Status: DONE
   Modules: docs, quote/proof DB
   Acceptance: Root cause recorded as stored proof `planned_quantity` created from stale case quantity.

2. Backend Creation Rule
   Status: DONE
   Modules: `services/tcp-quote-api/src/main/java/com/drcoffee/tcperp/quote/api/QuoteWorkflowController.java`
   Acceptance: Sample feedback proof creation reads current quote round tiers before case fallback.

3. Local Demo Repair
   Status: DONE
   Modules: local MySQL
   Acceptance: `PR-DEMO-20260505-002-01` planned quantity is updated to `1100 個`.

4. Verification
   Status: DONE
   Modules: quote backend, browser
   Acceptance: Backend compile passes and proof detail shows `1100 個`.

## Verification Log

- 2026-05-05: `mvn -pl services/tcp-quote-api -am -DskipTests compile` passed.
- 2026-05-05: `mvn -pl services/tcp-quote-api -am -DskipTests package` passed, and `docker compose -f docker/docker-compose.local.yml up -d tcp-quote-api` started the updated quote API.
- 2026-05-05: `http://localhost:8082/actuator/health` and `http://localhost:8083/actuator/health` returned `UP`.
- 2026-05-05: Local demo row `PR-DEMO-20260505-002-01` was repaired to `planned_quantity = 1100 個`.
- 2026-05-05: Browser verification on `http://localhost:5173/proofs/PR-DEMO-20260505-002-01` showed `予定数量 1100 個`.

## Risks

- Existing proof request quantity is editable business data. This pass avoids broad migration so manually corrected historical proof requests are not overwritten.
