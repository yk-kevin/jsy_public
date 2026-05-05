# Proof Factory Design Materials And Supplied Materials Plan

## Plan Lifecycle

Status: DONE

Spec Link: `docs/compass/proof-factory-design-materials-supplied-materials/spec.md`

## Scope In

- Read current proof/factory docs and implementation.
- Add database table for proof supplied-material rows.
- Copy supplied-material rows into reproof rounds and backfill existing uninitialized reproof rounds.
- Add production API endpoints and DTOs.
- Update API client types/methods.
- Update factory/proof detail UI for design file previews/downloads, role-specific label, return-to-prepress, and supplied-material editor.
- Verify with compile/typecheck and local browser/API checks.

## Scope Out

- No procurement order creation.
- No file deletion or shared-package version freeze.
- No independent factory portal.

## Slices

1. Investigation
   Status: DONE
   Modules: docs, `apps/tcp-erp-admin`, `services/tcp-production-api`, `packages/api-client`
   Acceptance: Current proof detail/factory page and API/table shape are understood.

2. Backend Data And API
   Status: DONE
   Modules: `services/tcp-common-spring`, `services/tcp-production-api`
   Acceptance: Proof detail includes supplied-material rows, save endpoint persists rows, return-to-prepress endpoint updates proof/case/handoff consistently.

3. API Client
   Status: DONE
   Modules: `packages/api-client`
   Acceptance: Frontend can call supplied-material and return-to-prepress APIs with typed responses.

4. Frontend UX
   Status: DONE
   Modules: `apps/tcp-erp-admin/src/pages/proofs`
   Acceptance: Factory page shows style files with previews/download links, role-specific wording, return-to-prepress modal, and supplied-material row editor.

5. Verification
   Status: DONE
   Modules: tests, local services, browser
   Acceptance: Java compile, frontend typecheck, Flyway migration, API checks, and browser checks pass.

6. Reproof Supplied Materials Defaults
   Status: DONE
   Modules: `services/tcp-production-api`, `services/tcp-common-spring`
   Acceptance: Creating a second-round/reproof proof copies previous-round supplied-material rows into the new proof; existing reproof rounds without supplied-material rows are backfilled; rows remain independent per round.

## Prompt Intake

- 2026-05-04: User requested image preview for style files, factory-accessible customer/prepress files, factory page wording adjustment, return-to-prepress action, and temporary factory-owned supplied-material request rows.
- 2026-05-04: User requested the factory page `打样设计资料` section support collapse/expand.
- 2026-05-04: User requested a planned date range field on each `支給資材` row.
- 2026-05-04: User requested proof request sheet viewing and download directly on the factory production/shipping page.
- 2026-05-04: User requested `打样请求书` and `打样设计资料` default collapsed on the factory production/shipping page.
- 2026-05-04: User requested second-round factory production/shipping pages bring `支給資材` items from the first round by default.

## Verification Log

- 2026-05-04: `docker exec docker-tcp-quote-api-1 mvn -pl services/tcp-production-api,services/tcp-platform-api -am -DskipTests compile` passed.
- 2026-05-04: `docker exec -w /workspace/apps/tcp-erp-admin docker-tcp-erp-admin-1 sh -lc '../../node_modules/.bin/tsc --noEmit --pretty false'` passed. The npm wrapper form hung in Docker I/O and was stopped after direct `tsc` had already passed.
- 2026-05-04: `docker exec docker-tcp-quote-api-1 mvn -pl services/tcp-core-api,services/tcp-quote-api,services/tcp-production-api,services/tcp-delivery-finance-api,services/tcp-platform-api -am -DskipTests package` passed.
- 2026-05-04: Restarted local APIs; ports 8081-8085 returned `/actuator/health` 200.
- 2026-05-04: Flyway V61 succeeded and created `production_proof_supplied_materials`.
- 2026-05-04: API verified `GET /api/production/v1/proofs/PR-QF-2026-0504-TOKYO-BEIJING-121334-01` returns `suppliedMaterials`; `PUT /supplied-materials` persisted a row and then was cleaned back to empty.
- 2026-05-04: API verified `GET /api/files/24/download` returned `200 image/png` and a valid PNG.
- 2026-05-04: Browser verified `/proofs/PR-QF-2026-0504-TOKYO-BEIJING-121334-01/factory` shows each style's customer sample and prepress design PNG preview plus download buttons, and shows the `支給資材` editor and `退回制版` action.
- 2026-05-04: `bash scripts/check-quote-proof-flow.sh QF-2026-0504-TOKYO-BEIJING-121334` passed with `errors=0 warnings=0`.
- 2026-05-04: `docker exec -w /workspace/apps/tcp-erp-admin docker-tcp-erp-admin-1 sh -lc '../../node_modules/.bin/tsc --noEmit --pretty false'` passed for the collapse/expand UI change.
- 2026-05-04: Browser verified `/proofs/PR-QF-2026-0504-TOKYO-BEIJING-121334-01/factory` defaults `打样设计资料` expanded, `收起` hides style material content, and `展开` restores it.
- 2026-05-04: `docker exec docker-tcp-quote-api-1 mvn -pl services/tcp-production-api -am -DskipTests compile` passed for the supplied-material planned date range change.
- 2026-05-04: `docker exec -w /workspace/apps/tcp-erp-admin docker-tcp-erp-admin-1 sh -lc '../../node_modules/.bin/tsc --noEmit --pretty false'` passed for the supplied-material planned date range UI change.
- 2026-05-04: `docker exec docker-tcp-quote-api-1 mvn -pl services/tcp-production-api -am -DskipTests package` passed; restarted production API and verified Flyway `V62` succeeded.
- 2026-05-04: API verified `PUT /api/production/v1/proofs/PR-QF-2026-0504-TOKYO-BEIJING-121334-01/supplied-materials` persisted `plannedFromDate=2026-05-10` and `plannedToDate=2026-05-18`; the temporary verification row was then removed.
- 2026-05-04: Browser verified adding a `支給資材` row on `/proofs/PR-QF-2026-0504-TOKYO-BEIJING-121334-01/factory` shows the `预定日期` date range input.
- 2026-05-04: `docker exec -w /workspace/apps/tcp-erp-admin docker-tcp-erp-admin-1 sh -lc '../../node_modules/.bin/tsc --noEmit --pretty false'` passed for the factory proof request sheet viewer/download change.
- 2026-05-04: Browser verified `/proofs/PR-QF-2026-0504-TOKYO-BEIJING-121334-01/factory` shows the `打样请求书` card, displays the current case number, and has an enabled `下载打样请求书` button.
- 2026-05-04: `docker exec -w /workspace/apps/tcp-erp-admin docker-tcp-erp-admin-1 sh -lc '../../node_modules/.bin/tsc --noEmit --pretty false'` passed for default-collapsed `打样请求书` and `打样设计资料`.
- 2026-05-04: Browser verified `/proofs/PR-QF-2026-0504-TOKYO-BEIJING-121334-01/factory` starts with two collapsed sections, shows two `展开` buttons, keeps `下载打样请求书` available, and restores request-sheet/design-material content when expanded independently.
- 2026-05-04: Reproof supplied-material copy/backfill implemented and verified. `mvn -pl services/tcp-production-api -am test` passed with 9 tests. Docker Maven package passed; restarted production API and Flyway applied V64. API verified `PR-QF-2026-0504-TOKYO-BEIJING-121334-01-R2` has 4 copied `suppliedMaterials` rows with independent IDs 11-14. `bash scripts/check-quote-proof-flow.sh QF-2026-0504-TOKYO-BEIJING-121334` passed with `errors=0 warnings=0`; local health checks returned MySQL healthy, 8081-8085 200, and 5173 200.
