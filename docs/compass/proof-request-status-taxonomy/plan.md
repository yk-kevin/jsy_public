# Plan: Proof Request Status Taxonomy

## Plan Lifecycle

| Item | Content |
| --- | --- |
| Status | DONE |
| Spec Link | ./spec.md |
| Start Trigger | 2026-05-05 proof request dropdown/search/status summary prompt. |
| End Condition | Proof request list status/round filters and dropdown master data match the ACTIVE spec, with verification recorded. |
| Last Updated | 2026-05-05 |

## Prompt Intake

| Date | Prompt Summary | Written To | Status |
| --- | --- | --- | --- |
| 2026-05-05 | User asked to summarize proof request dropdown search options and proof request statuses. | `spec.md` | ANALYZED |
| 2026-05-05 | User noted that proof termination is not currently implemented and re-proof is multi-round. | `spec.md` | ANALYZED |
| 2026-05-05 | User approved implementing the backend-aligned six-status proof request model and multi-round re-proof aggregation. | `spec.md` / `plan.md` | ACCEPTED_FOR_IMPLEMENTATION |

## Scope

### In

- Clean proof status dropdown master data to the six backend-aligned statuses.
- Add proof round group dropdown master data for first proof / re-proof aggregation.
- Update proof list page to use round-group filtering where re-proof means `round_no >= 2`.
- Update labels and tests for the list behavior.

### Out

- No proof termination/cancel action.
- No historical status migration for proof requests.
- No backend API filter rewrite in this pass; current proof list remains client-filtered after loading allowed rows.

## Implementation Slices

| Slice | Content | Main Files | Status |
| --- | --- | --- | --- |
| 1 | Current-state investigation | docs, proof pages, shared/API types, production workflow, dropdown migrations | Done |
| 2 | Draft proposed search/status vocabulary | `spec.md` | Done |
| 3 | Align draft with current backend re-proof implementation | `ProductionWorkflowController`, `spec.md` | Done |
| 4 | User confirmation | conversation | Done |
| 5 | Clean dropdown master data | DB migration | Done |
| 6 | Update proof list round aggregation and labels | `ProofListPage.tsx`, `StatusTag.tsx` | Done |
| 7 | Verification | frontend lint/test/browser, migration compile/package if needed | Done |

## Verification Log

| Date | Verification | Result | Notes |
| --- | --- | --- | --- |
| 2026-05-05 | Read proof flow spec, proof list page, dropdown option hook, shared/API proof types, production workflow controller, and dropdown migrations V34/V40/V43/V53 | PASS | Found current status dropdown mixes proof request, case handoff, shipment/customer feedback concepts. |
| 2026-05-05 | Re-read `createReproof`, `sendPrepress`, `shareFactory`, factory completion, sample feedback, and proof edit guards | PASS | Confirmed no proof termination action exists; re-proof creates a new row with incremented `round_no`, while the previous round remains `REPROOF_REQUIRED` and readonly. |
| 2026-05-05 | `npm --workspace apps/tcp-erp-admin run lint` | PASS | Type check passed after proof list/status label changes. |
| 2026-05-05 | `npm --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "proof list"` | PASS | Added coverage for re-proof round aggregation: `REPROOF` keeps round 2+ and hides round 1. |
| 2026-05-05 | `mvn -pl services/tcp-common-spring -DskipTests package` | PASS | Migration resource compiles in common package. |
| 2026-05-05 | `mvn -pl services/tcp-production-api -am -DskipTests package` | PASS | Production API package succeeded on host. Docker-perspective Maven run hung during common compile and was stopped; host jar was copied into the running production container mount and passed `jar tf` there. |
| 2026-05-05 | Restart local MySQL and production API on existing ports, then verify health | PASS | MySQL recovered healthy after an exit 137 event; production API restarted and 8081-8085 health endpoints are UP. |
| 2026-05-05 | Local MySQL schema/data check | PASS | Flyway V76 applied; active `proof.status` rows are the six approved statuses; active `proof.round_group` rows are `FIRST_PROOF` and `REPROOF`. |
| 2026-05-05 | Browser verification at `http://localhost:5173/proofs` | PASS | Status dropdown shows only six statuses; round dropdown shows `首轮打样` and `再打样`; selecting `再打样` filters list to multi-round proof rows. |
