# Proof Request Upstream Prefill Plan

## Plan Lifecycle

Status: DONE

Spec Link: `docs/compass/proof-request-upstream-prefill/spec.md`

## Scope In

- Add a proof request form default map derived from `production_proof_requests`.
- Apply defaults only when no saved form value exists.
- Verify backend compile and browser display.

## Scope Out

- No historical data migration.
- No broad cost-grid extraction.

## Prompt Intake

- 2026-05-05: User reported missing carry-over data in the proof request sheet.

## Slices

1. Spec And Mapping
   Status: DONE
   Modules: `docs/compass/proof-request-upstream-prefill`
   Acceptance: Initial field-source mapping is recorded.

2. Backend Prefill
   Status: DONE
   Modules: `services/tcp-production-api/src/main/java/com/drcoffee/tcperp/production/api/ProductionWorkflowController.java`
   Acceptance: Request form endpoint merges saved values, upstream defaults, then template defaults.

3. Verification
   Status: DONE
   Modules: production backend, browser
   Acceptance: Compile passes and the proof form shows upstream values.

## Verification Log

- 2026-05-05: `mvn -pl services/tcp-production-api -am -DskipTests compile` passed.
- 2026-05-05: `docker compose -f docker/docker-compose.local.yml run --rm --entrypoint "" tcp-production-api mvn -pl services/tcp-production-api -am -DskipTests package` passed.
- 2026-05-05: `http://localhost:8083/actuator/health` returned `UP`.
- 2026-05-05: Browser verification on `http://localhost:5173/proofs/PR-DEMO-20260505-002-01` showed request form upstream values including `予定交期 2026-05-12` and `予定数量 1100 個`.

## Risks

- Some acrylic production settings require a clearer source contract from cost templates before they can be safely auto-filled.
