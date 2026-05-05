# Quote Condition Change Quantity Scope Plan

## Plan Lifecycle

Status: DONE

Spec Link: `docs/compass/quote-condition-change-quantity-scope/spec.md`

## Scope In

- Trace frontend feedback dialog payload.
- Trace backend target quantity resolution and workbook copy.
- Fix history quantity price/amount hydration.
- Verify locally with the Tokyo/Beijing case or direct API.

## Scope Out

- Do not change unrelated quote version UI.
- Do not alter non-quote modules.

## Slices

1. Investigation
   Status: DONE
   Modules: `apps/tcp-erp-admin`, `services/tcp-quote-api`
   Acceptance: Identify whether stale quantities come from frontend payload, backend fallback, or workbook copy.

2. Quantity Scope Fix
   Status: DONE
   Modules: `services/tcp-quote-api`, `apps/tcp-erp-admin` if needed
   Acceptance: Empty selected source quantities are honored as empty, and new round workbooks only include target quantities.

3. History Amount Fix
   Status: DONE
   Modules: `services/tcp-quote-api`, `apps/tcp-erp-admin` if needed
   Acceptance: History detail quantity tiers show unit price and amount.

4. Verification
   Status: DONE
   Modules: tests, DB/API, local services
   Acceptance: Lint/compile pass and local scenario/API verification passes.

## Prompt Intake

- 2026-05-04: User reported the condition-change re-quote bug and clarified expected quantity/history behavior.

## Verification Log

- 2026-05-04: `docker exec docker-tcp-quote-api-1 mvn -pl services/tcp-quote-api -am -DskipTests compile` passed.
- 2026-05-04: `docker exec docker-tcp-erp-admin-1 npm --workspace tcp-erp-admin run lint` passed.
- 2026-05-04: `docker exec docker-tcp-quote-api-1 mvn -pl services/tcp-core-api,services/tcp-quote-api,services/tcp-production-api,services/tcp-delivery-finance-api,services/tcp-platform-api -am -DskipTests package` passed.
- 2026-05-04: Restarted local API services on ports 8081-8085; all `/actuator/health` endpoints returned 200.
- 2026-05-04: Verified Flyway versions 59 and 60 succeeded in local MySQL.
- 2026-05-04: Repaired local case `QF-2026-0504-TOKYO-BEIJING-121334`: V2 quantity tiers and cost grid quantity sheets are 2500-only; V1 history keeps 1000/2000/3000 with unit price and amount.
- 2026-05-04: API verification passed: current estimate detail returns only quantity 2500 with unit price 248 and amount 619500; first-round history returns 1000/2000/3000 with unit prices and amounts; V2 grid workbook returns only the 2500 cost quantity sheet plus quote sheet.
- 2026-05-04: Browser verification at `http://localhost:5173/estimates/QF-2026-0504-TOKYO-BEIJING-121334/calculation` showed `数量候选 : 2,500` and only the `数量：2,500` cost quantity accordion.
