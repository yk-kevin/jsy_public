# Cost Quantity Header Rows Plan

## Plan Lifecycle

Status: DONE

Spec Link: `docs/compass/cost-quantity-header-rows/spec.md`

## Scope In

- Remove cost quantity assumption rows from frontend rendering.
- Add a forward migration to delete the assumption rows/cells and rewrite formula dependencies.
- Update quote generation so it no longer reads `L10/L1/Y1`.
- Rebuild/restart local services so the current browser reflects the fix.

## Scope Out

- Do not alter part/material master source behavior.
- Do not change non-quantity-sheet template modules.

## Slices

1. UI Split
   Status: SUPERSEDED
   Modules: `apps/tcp-erp-admin`
   Acceptance: Superseded by full removal.

2. UI Removal
   Status: DONE
   Modules: `apps/tcp-erp-admin`
   Acceptance: No `計算前提` block exists on estimate calculation or template master pages.

3. Data and Formula Cleanup
   Status: DONE
   Modules: `services/tcp-common-spring/src/main/resources/db/migration`
   Acceptance: Assumption rows/cells are deleted and current formulas do not reference their cell refs.

4. Quote Output Update
   Status: DONE
   Modules: `services/tcp-quote-api`
   Acceptance: Grid quote document generation derives quantity from sheet name and amounts from detail rows.

5. Verification
   Status: DONE
   Modules: frontend, DB, local services
   Acceptance: Lint/compile pass, migration applies, services are healthy, calculation page returns 200.

## Prompt Intake

- 2026-05-04: User clarified the first four rows are not parts and should not appear in the `部件` column.
- 2026-05-04: User clarified that the separate `計算前提` area itself should not exist and asked to remove it from every aspect.

## Verification Log

- 2026-05-04: DB inspection confirmed template version `3` and workbook `11` have B-column values for `sales`, `pattern`, `perPattern`, and `quantity`, causing the labels to appear under the `部件` column.
- 2026-05-04: `docker exec docker-tcp-erp-admin-1 npm --workspace tcp-erp-admin run lint` passed.
- 2026-05-04: `docker exec docker-tcp-quote-api-1 mvn -pl services/tcp-quote-api -am -DskipTests compile` passed.
- 2026-05-04: `docker exec docker-tcp-quote-api-1 mvn -pl services/tcp-core-api,services/tcp-quote-api,services/tcp-production-api,services/tcp-delivery-finance-api,services/tcp-platform-api -am -DskipTests package` passed.
- 2026-05-04: Restarted all five local APIs; health endpoints on 8081-8085 returned HTTP 200.
- 2026-05-04: Local MySQL is at Flyway V56. Template version `3` bad B-cell count is `0`; workbook for case `1012` bad B-cell count is `0`.
- 2026-05-04: Removed the frontend `計算前提` components from estimate calculation and cost grid template master pages.
- 2026-05-04: Added V58 to delete `sales`, `pattern`, `perPattern`, and `quantity` cost quantity rows/cells, remove output mappings to `L1/L8/L9/L10/Y1/AH1`, and rewrite formulas to sheet quantity placeholders.
- 2026-05-04: Added V59 to correct existing workbook summary ranges from `AH1` to `AH13`.
- 2026-05-04: `docker exec docker-tcp-erp-admin-1 npm --workspace tcp-erp-admin run lint` passed.
- 2026-05-04: `docker exec docker-tcp-quote-api-1 mvn -pl services/tcp-quote-api -am -DskipTests compile` passed.
- 2026-05-04: `docker exec docker-tcp-quote-api-1 mvn -pl services/tcp-core-api,services/tcp-quote-api,services/tcp-production-api,services/tcp-delivery-finance-api,services/tcp-platform-api -am -DskipTests package` passed after V58 and again after V59.
- 2026-05-04: Local MySQL Flyway is at V59. DB verification returned zero assumption rows/cells, zero old formula refs, zero old output mappings, and zero old master order formulas.
- 2026-05-04: Recalculated workbook `11` for case `QF-2026-0504-TOKYO-BEIJING-121334`; all five local APIs returned HTTP 200 health, and the calculation/template pages returned HTTP 200 from `localhost:5173`.
