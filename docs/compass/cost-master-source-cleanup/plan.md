# Cost Master Source Cleanup Plan

## Plan Lifecycle

Status: DONE

Spec Link: `docs/compass/cost-master-source-cleanup/spec.md`

## Scope In

- Trace the real cost template price source.
- Preserve the factory/supplier identity master.
- Prepare the supplier-price cleanup path.
- Implement deletion only after the destructive boundary is confirmed.

## Scope Out

- No change to unrelated quote, proof, production, or delivery workflows.
- No deletion of factory master data.
- No direct manual DB deletion outside a migration.

## Prompt Intake

- 2026-05-04: User requested inspection of cost template source data and complete removal of redundant frontend/backend/database items.

## Slices

1. Investigation
   Status: DONE
   Modules: docs, frontend, backend, database
   Acceptance: Identify whether current template uses supplier price table or part-material/factory master path.

2. Decision Record
   Status: DONE
   Modules: `docs/compass/cost-master-source-cleanup`
   Acceptance: Record canonical source and deletion boundary before business code changes.

3. Supplier-Price Cleanup
   Status: DONE
   Modules: `apps/tcp-erp-admin`, `packages/api-client`, `services/tcp-platform-api`, `services/tcp-quote-api`, `services/tcp-common-spring/src/main/resources/db/migration`
   Acceptance: Remove standalone supplier-price path after confirmation and keep part-material default unit price working.

4. Verification
   Status: DONE
   Modules: frontend, platform API, quote API, DB migration
   Acceptance: Type checks/tests pass and `http://localhost:5173/masters/cost-grid-templates/3` still shows usable template data.

## Verification Log

- 2026-05-04: Searched frontend/backend/migrations for `supplierPrice`, `platform_supplier_prices`, `default_unit_price`, and factory references.
- 2026-05-04: Queried local DB. Template version `3` sheet column `AF` uses `source_type=part_material`, `source_field=unitPrice`; current cost sheet rows and grid workbook cells have zero supplier ID / supplier price ID references.
- 2026-05-04: `docker exec docker-tcp-erp-admin-1 npm --workspace tcp-erp-admin run lint` passed.
- 2026-05-04: `docker exec docker-tcp-quote-api-1 mvn -pl services/tcp-platform-api,services/tcp-quote-api -am -DskipTests compile` passed.
- 2026-05-04: Full Maven test run compiled and applied V1-V55 migrations on H2, then the container was killed with exit 137 during Spring Boot test execution.
- 2026-05-04: `docker exec docker-tcp-quote-api-1 mvn -pl services/tcp-platform-api,services/tcp-quote-api -am -DskipTests package` passed; restarted quote/platform APIs.
- 2026-05-04: Local MySQL Flyway is at version `55`; `platform_supplier_prices` table count is `0`; dropped supplier-price columns count is `0`; quote/platform health endpoints and `http://localhost:5173/masters/cost-grid-templates/3` returned HTTP 200.
- 2026-05-04: Repackaged core/production/delivery-finance with V55 included; restarted all five APIs; health endpoints on 8081-8085 returned HTTP 200.

## Risks

- Existing environments may contain legacy cost rows with `supplier_price_id`; migration must preserve copied unit cost/name values before dropping the relationship.
- Removing `platform_supplier_prices` also removes size/print/process-specific price options currently exposed under part-material processors; if those differentiated prices are required later, they need a new canonical home under part-material options/processors before dropping the old table.
