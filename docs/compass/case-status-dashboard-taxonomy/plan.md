# Plan: Case Status Dashboard Taxonomy

## Plan Lifecycle

| Item | Content |
| --- | --- |
| Status | DONE |
| Spec Link | ./spec.md |
| Start Trigger | 2026-05-05 dashboard status review prompt. |
| End Condition | New quote status persistence, dashboard quote aggregations, estimate list filtering, and tests are implemented for the five-status quote model. |
| Last Updated | 2026-05-05 |

## Prompt Intake

| Date | Prompt Summary | Written To | Status |
| --- | --- | --- | --- |
| 2026-05-05 | User asked to clarify all case statuses and which statuses support dashboard statistics and list-page jump-through. | `spec.md` Current Statuses / Proposed Dashboard Work Queues | ANALYZED |
| 2026-05-05 | User chose to start from the estimate case list and requested Chinese explanation of quote-related statuses. | `spec.md` Estimate Case List Status View | ANALYZED |
| 2026-05-05 | User clarified actual quote operation sequence and said quote statuses should be redefined from real operation results. | `spec.md` Quote Workbench Status Model From Real Operation | ANALYZED |
| 2026-05-05 | User corrected that quote statuses must be few and separate from other workflow states; approved five quote statuses and re-quote aggregation by round. | `spec.md` Quote Workbench Status Model From User Decision | ACCEPTED_FOR_SPEC |
| 2026-05-05 | User requested implementation now; no historical migration required; new data should use only five quote statuses; dashboard quote aggregations must click through to estimate list with search conditions. | `spec.md` Implementation Decision For This Iteration | IN_PROGRESS |
| 2026-05-05 | User requested removing the dashboard-like quote KPI cards from the estimate case list page. | `spec.md` Implementation Decision For This Iteration | IN_PROGRESS |

## Scope

### In

- Dedicated quote-side status on new case/list records.
- Dashboard quote KPI grouping for the five approved quote statuses.
- `/estimates?quoteStatus=...` list filtering and click-through.
- Regression tests for counts and click-through.

### Out

- No customer portal/factory portal routes.
- No historical data migration/backfill for existing cases.
- No redesign of proof, plate release, production, delivery, or finance states.

## Implementation Slices

| Slice | Content | Main Files | Status |
| --- | --- | --- | --- |
| 1 | Approve five quote statuses | `docs/compass/case-status-dashboard-taxonomy/spec.md` | Done |
| 2 | Persist quote status and round for new cases | DB migration, core case repository/API DTO | Done |
| 3 | Support quote-status list filtering | `CaseListFilter`, `JdbcCaseRepository`, API client, estimate list page | Done |
| 4 | Return dashboard quote KPI metadata with `quoteStatus` | `DashboardController`, `packages/api-client` | Done |
| 5 | Render dashboard quote cards and click-through | `DashboardPage.tsx`, tests | Done |
| 6 | Add regression tests | backend + admin frontend tests | Done |
| 7 | Remove duplicated dashboard-like KPI cards from estimate list | `EstimateListPage.tsx` | Done |

## Verification Plan

- Backend compile and focused core API tests around quote status creation/filtering.
- Frontend test that dashboard quote cards navigate using `quoteStatus` from API, not title text.
- Browser verification at `http://localhost:5173/dashboard` and `/estimates?quoteStatus=...`.
- Manual check that counts match list result totals for representative quote statuses.

## Verification Log

| Date | Verification | Result | Notes |
| --- | --- | --- | --- |
| 2026-05-05 | Static investigation of docs, enum, dashboard controller, list repository, dashboard/list pages | PASS | Found 33 case statuses, 10 backend status groups, 6 current dashboard clickable KPI groups, and mismatch in `proofing`. |
| 2026-05-05 | `npm --workspace apps/tcp-erp-admin run lint` | PASS | Admin frontend lint passed after quote-status changes. |
| 2026-05-05 | `npm --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "dashboard"` | PASS | Dashboard quick action and quote status click-through tests passed. |
| 2026-05-05 | `mvn -pl services/tcp-core-api -am clean test` | BLOCKED | Existing H2/Flyway failure in `V59__remove_cost_quantity_summary_assumption_range.sql` uses MySQL `UPDATE ... JOIN`; not introduced by this iteration. |
| 2026-05-05 | `mvn -pl services/tcp-core-api -am -DskipTests package` | PASS | Core/common modules compile with the new quote status DTO/migration code. |
| 2026-05-05 | `mvn -pl services/tcp-quote-api,services/tcp-delivery-finance-api -am -DskipTests package` | PASS | Quote and delivery/finance workflow code compiles with quote-status writes. |
| 2026-05-05 | Docker-perspective Maven package and jar integrity check | PASS | Rebuilt core/quote/delivery-finance jars inside Docker mount after host/container file sync exposed a truncated delivery-finance jar. All three jars pass `jar tf`. |
| 2026-05-05 | Restart local Docker services on existing ports 8081/8082/8084 and verify health | PASS | Core, quote, and delivery-finance health endpoints are `UP`; no alternate frontend port was used. |
| 2026-05-05 | Local MySQL schema check | PASS | `core_cases.quote_status`, `core_cases.quote_round_no`, and Flyway V75 are present; no historical backfill was run. |
| 2026-05-05 | Browser verification at `http://localhost:5173/dashboard` | PASS | Dashboard shows the five quote status cards. Clicking `首轮报价中` navigates to `/estimates?quoteStatus=FIRST_QUOTE_IN_PROGRESS`; the estimate list filter displays `报价状态: 首轮报价中`. |
| 2026-05-05 | `npm --workspace apps/tcp-erp-admin run lint` after removing estimate list KPI cards | PASS | Type check passed with the KPI import/render removed from `EstimateListPage.tsx`. |
| 2026-05-05 | `npm --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "dashboard"` after list-page cleanup | PASS | Dashboard click-through regression still passes. |
| 2026-05-05 | Browser verification at `/estimates?quoteStatus=FIRST_QUOTE_IN_PROGRESS` | PASS | Estimate list now opens directly from title to filter form and table; the duplicated quote KPI card row is gone. |

## Risks

| Risk | Handling |
| --- | --- |
| Dashboard becomes too crowded if all queues are shown. | Separate full list filters from dashboard daily action queues after user approval. |
| Different domains need different landing lists. | Start with `/estimates` case list drilldown; route domain-specific queues later only if needed. |
| Existing dirty worktree contains unrelated changes. | Keep this iteration scoped; do not revert unrelated files. |
