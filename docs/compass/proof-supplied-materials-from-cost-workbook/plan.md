# Proof Supplied Materials From Cost Workbook Plan

## Plan Lifecycle

Status: DONE

Spec Link: `docs/compass/proof-supplied-materials-from-cost-workbook/spec.md`

## Scope In

- Add migration for `production_proof_supplied_materials.order_target`.
- Update production API DTO/save/read logic and derived defaults.
- Update API client type.
- Update factory production page form.
- Run backend/frontend verification and restart production API.

## Scope Out

- No quote API endpoint addition.
- No historical supplied-material migration.
- No browser save mutation on active demo data.

## Prompt Intake

- 2026-05-05: User requested `支給資材` auto-fetch from current quote round cost workbook and default consumption quantity from current sample production total.
- 2026-05-05: User requested removing the date field and filling detail from the cost row's later fields such as size.
- 2026-05-05: User reported `セット代` and `検品代` should be included because they have quantity and amount expenses even when order target is blank/0.

## Slices

1. Spec And Source Investigation
   Status: DONE
   Modules: docs, quote workbook schema, local DB
   Acceptance: Source columns and demo data shape are identified.

2. Schema And Backend
   Status: DONE
   Modules: `services/tcp-common-spring/src/main/resources/db/migration`, `services/tcp-production-api`
   Acceptance: Supplied materials include structured order target and derive rows when none are saved.

3. Frontend/API Client
   Status: DONE
   Modules: `packages/api-client`, `apps/tcp-erp-admin/src/pages/proofs/ProofFactoryPage.tsx`
   Acceptance: Form shows/saves part name and order target.

4. Verification
   Status: DONE
   Modules: admin frontend, production backend
   Acceptance: Typecheck/compile/package pass and production API health is UP.

5. Remove Date And Derive Details
   Status: DONE
   Modules: `apps/tcp-erp-admin/src/pages/proofs/ProofFactoryPage.tsx`, `services/tcp-production-api`
   Acceptance: Date field is gone and derived details include cost-row descriptive values.

6. Include Cost Bearing Rows Without Order Target
   Status: DONE
   Modules: `services/tcp-production-api`
   Acceptance: Rows with valid part name, positive order quantity, and positive amount are derived even when order target is blank/0.

## Verification Log

- 2026-05-05: `PATH="/Applications/Codex.app/Contents/Resources:$PATH" /Applications/Codex.app/Contents/Resources/node /usr/local/lib/node_modules/npm/bin/npm-cli.js --workspace tcp-erp-admin run lint` passed.
- 2026-05-05: `mvn -pl services/tcp-production-api -am -DskipTests compile` passed.
- 2026-05-05: `docker compose -f docker/docker-compose.local.yml run --rm --entrypoint "" tcp-production-api mvn -pl services/tcp-production-api -am -DskipTests package` passed.
- 2026-05-05: Restarted local MySQL and `tcp-production-api`; `http://localhost:8083/actuator/health` returned `UP`.
- 2026-05-05: Local DB verification for `PR-DEMO-20260505-002-01` found current quote sheet `104`, derived sample quantity total `60`, and derived supplied materials `台紙 / 資料`, `取説 / 資料`, `OPP / 城北商会`.
- 2026-05-05: Direct unauthenticated curl to production proof detail returned `401`, so browser/API verification was not used to avoid login/session mutation.
- 2026-05-05: Re-ran `PATH="/Applications/Codex.app/Contents/Resources:$PATH" /Applications/Codex.app/Contents/Resources/node /usr/local/lib/node_modules/npm/bin/npm-cli.js --workspace tcp-erp-admin run lint`; passed after removing supplied-material date field and isolating factory-page auxiliary data loading.
- 2026-05-05: Re-ran `mvn -pl services/tcp-production-api -am -DskipTests compile`; passed after adding derived detail text.
- 2026-05-05: Local Maven `mvn -pl services/tcp-production-api -am -DskipTests package` passed. A Docker-internal package attempt was killed during jar repackage and left a partial jar in Docker's mount view; recovered by copying the completed local jar into the mounted path and restarting `tcp-production-api`.
- 2026-05-05: `http://localhost:8083/actuator/health` returned `{"groups":["liveness","readiness"],"status":"UP"}` after restart.
- 2026-05-05: Authenticated API check for `PR-DEMO-20260505-002-01` returned supplied materials `台紙 / 資料`, `取説 / 資料`, `OPP / 城北商会`, quantity `60`, with details from material/size/print/process fields and no planned dates.
- 2026-05-05: Browser verification at `http://localhost:5173/proofs/PR-DEMO-20260505-002-01/factory` confirmed no planned-date field, visible `部件名字`/`订购对象`/`消耗数量`/`详细`, and details including `材料`, `尺寸`, `印刷色`, `加工`. No save action was performed.
- 2026-05-05: Re-ran `mvn -pl services/tcp-production-api -am -DskipTests compile`; passed after changing the filter to positive order quantity + positive amount.
- 2026-05-05: Re-ran `mvn -pl services/tcp-production-api -am -DskipTests package`; passed. Copied the completed local jar into Docker's mount view before restart to avoid partial-jar reads.
- 2026-05-05: Restarted `tcp-production-api`; `http://localhost:8083/actuator/health` returned `UP`.
- 2026-05-05: Authenticated API check for `PR-DEMO-20260505-002-01` returned `セット代`, `検品代`, and `国内運賃` in addition to the previous rows, with order quantity/unit price/amount in detail.
- 2026-05-05: Browser verification at `http://localhost:5173/proofs/PR-DEMO-20260505-002-01/factory` confirmed `セット代` and `検品代` are visible with `金額: 19800` and `金額: 5500`. No save action was performed.

## Risks

- Existing demo MySQL has recently exited during production API restarts; verification may need to bring MySQL and production API up together.
