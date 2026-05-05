# Requote New Quantity Candidates Plan

## Plan Lifecycle

Status: DONE

Spec Link: `docs/compass/requote-new-quantity-candidates/spec.md`

## Scope In

- Inspect frontend feedback payload and backend target quantity resolution.
- Sync case quantity candidates after new quote round creation.
- Verify quote backend compile.

## Scope Out

- No historical data repair.
- No browser automation unless needed after backend verification.

## Prompt Intake

- 2026-05-05: User reported second-round quantity candidates incorrectly retain old values when only a new quantity is entered.
- 2026-05-05: User confirmed the header still shows old candidates for `DEMO-20260505-002`; investigation found current quote tiers/workbook are already `1100`, while the UI header prefers stale case candidates.

## Slices

1. Spec And Plan
   Status: DONE
   Modules: `docs/compass/requote-new-quantity-candidates`
   Acceptance: Bug and expected rule are recorded.

2. Backend Quantity Sync
   Status: DONE
   Modules: `services/tcp-quote-api/src/main/java/com/drcoffee/tcperp/quote/api/QuoteWorkflowController.java`
   Acceptance: New quote round synchronizes case candidates to resolved target quantities.

3. Verification
   Status: DONE
   Modules: quote backend, frontend workbench
   Acceptance: Maven compile passes and frontend typecheck passes.

4. Workbench Display Precedence
   Status: DONE
   Modules: `apps/tcp-erp-admin/src/pages/estimates/EstimateCalculationPage.tsx`
   Acceptance: Header and workbench quantity logic prefer current workbook/current quote tiers before case fallback.

## Verification Log

- 2026-05-05: `docker compose -f docker/docker-compose.local.yml run --rm --entrypoint "" tcp-quote-api mvn -pl services/tcp-quote-api -am -DskipTests compile` passed.
- 2026-05-05: `PATH="/Applications/Codex.app/Contents/Resources:$PATH" /Applications/Codex.app/Contents/Resources/node /usr/local/lib/node_modules/npm/bin/npm-cli.js --workspace tcp-erp-admin run lint` passed.
- 2026-05-05: Browser verification on `http://localhost:5173/estimates/DEMO-20260505-002/calculation` showed `数量候选 : 1,100` and no old `1,000 / 3,000 / 5,000` sequence.
- 2026-05-05: Local demo record `DEMO-20260505-002` was repaired from current quote version tiers so `core_cases.expected_quantity_candidates = 1100`.

## Risks

- This pass does not run a broad historical migration; only the current local demo row was repaired for verification.
