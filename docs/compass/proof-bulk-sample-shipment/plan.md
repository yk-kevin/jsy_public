# Proof Bulk Sample Shipment Plan

## Plan Lifecycle

Status: DONE

Spec Link: `docs/compass/proof-bulk-sample-shipment/spec.md`

## Scope In

- Backend batch shipment input/endpoint.
- API client method.
- Factory page form reshape from single style to all-style shared quantity.
- Recipient and shipment date defaults for customer/sales destinations.
- Compile/typecheck and browser verification on `localhost:5173`.

## Scope Out

- Shipment edit/delete.
- Receiving page behavior changes.
- Historical shipment migration.

## Prompt Intake

- 2026-05-05: User requested shipment registration as all-style batch quantities to customer or operations/sales.
- 2026-05-05: User clarified the quantity is shared across all styles, customer recipient must come from customer master data, sales recipient defaults to the first sales user, and shipped date defaults to today.

## Slices

1. Spec And Existing Flow Review
   Status: DONE
   Modules: docs, production API, factory page
   Acceptance: Current single-style shipment flow and state boundary identified.

2. Backend Batch Endpoint
   Status: DONE
   Modules: `services/tcp-production-api`
   Acceptance: Batch API validates proof/status/destination and inserts one row per positive style quantity.

3. Frontend/API Client
   Status: DONE
   Modules: `packages/api-client`, `apps/tcp-erp-admin/src/pages/proofs/ProofFactoryPage.tsx`
   Acceptance: Factory page shows all sample styles as included rows, uses one shared positive quantity for all rows, and auto-fills recipient/date defaults.

4. Verification
   Status: DONE
   Modules: frontend/backend/local services
   Acceptance: Compile/typecheck pass, production API health is UP, browser shows shared-quantity batch UI and defaults.

## Verification Log

- `PATH="/Applications/Codex.app/Contents/Resources:$PATH" /Applications/Codex.app/Contents/Resources/node /usr/local/lib/node_modules/npm/bin/npm-cli.js --workspace tcp-erp-admin run lint` passed.
- `mvn -pl services/tcp-production-api -am -DskipTests compile` passed.
- `mvn -pl services/tcp-production-api -am -DskipTests package` passed; packaged jar was copied into the Docker workspace mount and `tcp-production-api` was restarted.
- `curl -fsS http://localhost:8083/actuator/health` returned `UP`.
- Browser verified `http://localhost:5173/proofs/PR-DEMO-20260505-002-01/factory`: the old single `发货样式` selector is gone, the old shared quantity field is gone, and `样式A/样式B/样式C` each show `本次发货数量`. No shipment submit/save action was performed.
- `PATH="/Applications/Codex.app/Contents/Resources:$PATH" /Applications/Codex.app/Contents/Resources/node /usr/local/lib/node_modules/npm/bin/npm-cli.js --workspace tcp-erp-admin run lint` passed after the shared-quantity/default-recipient adjustment.
- `mvn -pl services/tcp-production-api -am -DskipTests compile` passed after adding `customerId` to proof detail.
- `mvn -pl services/tcp-production-api -am -DskipTests package` passed; packaged jar was copied into the Docker workspace mount and `tcp-production-api` was restarted.
- `curl -fsS http://localhost:8083/actuator/health` returned `UP`.
- Browser verified `http://localhost:5173/proofs/PR-DEMO-20260505-002-01/factory`: only one `每个样式发货数量` input remains, per-style quantity inputs are gone, shipment date defaults to `2026-05-05`, sales recipient defaults to `Smoke Sales`, and selecting `客户` auto-fills recipient as `佐藤 花子` from customer master/default contact. No shipment submit/save action was performed.

## Risks

- Existing demo data may already contain shipment rows; verification should avoid saving unless explicitly needed.
