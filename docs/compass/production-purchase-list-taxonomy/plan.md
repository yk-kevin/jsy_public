# Plan: Production Purchase List Status Taxonomy

## Plan Lifecycle

| Item | Content |
| --- | --- |
| Status | DONE |
| Spec Link | ./spec.md |
| Start Trigger | 2026-05-05 `下版/生产/采购列表` cleanup prompt. |
| End Condition | Dedicated list page, dropdown master data, backend status groups, tests, and verification are complete. |
| Last Updated | 2026-05-05 |

## Prompt Intake

| Date | Prompt Summary | Written To | Status |
| --- | --- | --- | --- |
| 2026-05-05 | User moved the status/list cleanup work to the `下版/生产/采购列表`. | `spec.md` / `plan.md` | ACCEPTED_FOR_IMPLEMENTATION |
| 2026-05-05 | Prior production status principle: normalize detail/list display to `下版/生产联络`, `生产中`, `生産完了`, `最终报价`, `入账`; do not expose shipment/receiving/purchase posting as separate display states. | `spec.md` | USED_AS_BUSINESS_RULE |
| 2026-05-05 | User requested updating dashboard after the production/purchase list change. | `spec.md` / `plan.md` | ACCEPTED_FOR_IMPLEMENTATION |
| 2026-05-05 | User requested updating the dashboard `进行中案件流程` states. | `spec.md` / `plan.md` | ACCEPTED_FOR_IMPLEMENTATION |

## Scope

### In

- Production-list status group options in dropdown master data.
- Backend `statusGroup` filters for the five grouped production-list statuses.
- Dedicated React list page for `/production/instructions`.
- Frontend tests for grouped status filtering and normalized status display.
- Dashboard production KPI cards using the same grouped status taxonomy.
- Dashboard in-progress case flow using the same compact stage language.

### Out

- No production detail page layout work.
- No purchase receiving route/menu restoration.
- No historical status rewrite.

## Implementation Slices

| Slice | Content | Main Files | Status |
| --- | --- | --- | --- |
| 1 | Current-state investigation | routes, generic list page, production detail, core case list status groups, formal production specs | Done |
| 2 | Write active business spec and execution plan | `docs/compass/production-purchase-list-taxonomy/` | Done |
| 3 | Add dropdown master data and backend status groups | common migration, `JdbcCaseRepository` | Done |
| 4 | Add dedicated production purchase list page | `apps/tcp-erp-admin/src/pages/production/ProductionPurchaseListPage.tsx`, routes | Done |
| 5 | Add/update tests | `apps/tcp-erp-admin/src/App.test.tsx` | Done |
| 6 | Add dashboard production KPI aggregation and click-through | `DashboardController`, `DashboardPage.tsx`, API types, list query handling | Done |
| 7 | Update dashboard in-progress flow stages | `BusinessFlowOverview.tsx`, `DashboardController`, dashboard tests | Done |
| 8 | Verification and plan log update | lint/test/package/browser if needed | Done |

## Verification Log

| Date | Verification | Result | Notes |
| --- | --- | --- | --- |
| 2026-05-05 | Read current route, generic workflow list, case status enum/shared labels, core statusGroup implementation, production detail status normalization, production package API, delivery finance purchase/status transitions, and formal production specs. | PASS | Current list is generic and raw-status based; detail page already has the desired five-label normalization. |
| 2026-05-05 | `PATH=/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH npm --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "production purchase list"` | PASS | Added focused test for normalized list display and `生産完了` grouped filtering. |
| 2026-05-05 | `PATH=/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH npm --workspace apps/tcp-erp-admin run lint` | PASS | Host Homebrew Node is currently broken by missing `libicui18n.73.dylib`, so verification used the bundled Codex Node runtime. |
| 2026-05-05 | `PATH=/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH npm --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "production"` | PASS | Production route, normalized list filter, and shipped readonly-history coverage passed. Ant Design emitted existing deprecation/context warnings. |
| 2026-05-05 | `mvn -pl services/tcp-common-spring -DskipTests package` | PASS | Migration resources packaged successfully. |
| 2026-05-05 | `mvn -pl services/tcp-core-api -am -DskipTests package` | PASS | Core API compiles with new statusGroup branches. |
| 2026-05-05 | Restart local `tcp-core-api` and check health | PASS | Docker initially saw a corrupt synced core jar after rebuild; copied the host-built jar into the container path and restarted. Core health is UP. |
| 2026-05-05 | Local MySQL migration check | PASS | Flyway V77 applied; `production.purchase.stage` has the five active options. |
| 2026-05-05 | Local service health check for ports 8081-8085 and Vite path check for `/production/instructions` | PASS | All backend health endpoints are UP; Vite serves the route at localhost:5173. |
| 2026-05-05 | `PATH=/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH npm --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "dashboard"` | PASS | Dashboard quote KPI and production KPI click-through tests passed. |
| 2026-05-05 | `PATH=/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH npm --workspace apps/tcp-erp-admin run lint` | PASS | Frontend type check passed. |
| 2026-05-05 | `mvn -pl services/tcp-core-api -am -DskipTests package` | PASS | Core API compiles with dashboard `productionKpis`. |
| 2026-05-05 | `PATH=/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH npm --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "production purchase list"` | PASS | Production list grouped filter still passes after URL query support. |
| 2026-05-05 | Restart local `tcp-core-api` and check health | PASS | Re-copied the rebuilt core jar into the Docker container path before restart to avoid Docker file-sync jar truncation. Core health is UP. |
| 2026-05-05 | `PATH=/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH npm --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "dashboard"` | PASS | Dashboard flow now shows the compact seven-stage line and keeps quote/production KPI click-through working. |
| 2026-05-05 | `PATH=/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH npm --workspace apps/tcp-erp-admin run lint` | PASS | Frontend type check passed after flow and status tag updates. |
| 2026-05-05 | `mvn -pl services/tcp-core-api -am -DskipTests package` | PASS | Core API compiles with normalized flow `stepIndex` and flow status labels. |
| 2026-05-05 | Restart local `tcp-core-api` and check health | PASS | Re-copied the rebuilt core jar into the Docker container path before restart. Core health is UP. |
