# Proof Bulk Sample Shipment Spec

## Spec Lifecycle

Status: IMPLEMENTED

Start Trigger: 2026-05-05 user pointed to factory shipment registration and requested shipping all styles in one operation, with per-style quantities to customer or operations/sales.

End Condition: Factory shipment registration lets the user select one destination type and shared shipment metadata, then enter quantities for every sample style in one submit. The backend creates shipment records only for positive per-style quantities.

## Owner Prompt Log

- 2026-05-05: User said shipment registration should not send styles one by one; shipment should cover all styles, with each style quantity sent to customer or to operations/sales.
- 2026-05-05: User clarified that all styles in one shipment use the same quantity, not independent per-style quantities. If destination is customer, recipient is auto-filled from customer master data. If destination is sales/operations, recipient defaults to the first sales user in the system. Shipment date defaults to today.

## Business Context

Factory proof shipment is a batch operation. In real work, the factory prepares a shipment to either the customer or internal operations/sales and includes quantities for multiple sample styles. The UI should match that operation instead of forcing one shipment record per style manually.

## Canonical Rule

- Shipment destination is selected once per registration: `SALES` for operations/sales, or `CUSTOMER` for customer.
- Recipient, shipped date, tracking number, delivery company, remark, and shipment quantity are shared by the registration.
- If destination is `CUSTOMER`, recipient defaults from customer master data: default contact name when available, otherwise customer name.
- If destination is `SALES`, recipient defaults to the first active sales user name available in the system.
- Shipment date defaults to the current local date.
- Each current proof sample style is displayed for confirmation with planned/produced quantity context, but quantity is entered once as `每个样式发货数量`.
- One positive shared quantity creates one `production_proof_sample_shipments` record for every current proof sample style.
- Shared quantity must be positive.
- Existing one-row shipment records remain valid history; this iteration changes creation UX and adds a batch API.

## Scope In

- Add backend batch shipment endpoint for proof sample shipments.
- Keep single-shipment endpoint available for existing callers/tests.
- Update API client with batch shipment call.
- Replace factory page shipment form with an all-style shipment quantity and style confirmation rows.

## Scope Out

- No shipment deletion/editing.
- No stock movement changes.
- No automatic carrier grouping beyond shared metadata in one submit.
- No migration of historical shipment records.

## Acceptance Criteria

- Factory page shipment registration no longer asks for one `发货样式` selector.
- Factory page shows all sample styles as included rows, but only one shared shipment quantity input.
- User can choose `营业/运营` or `客户` once and register the same quantity for every current style in one action.
- Customer destination auto-fills recipient from customer master data.
- Sales destination auto-fills recipient from the first active sales user.
- Shipment date defaults to today.
- Backend creates shipment records for all current styles using the shared quantity.
- Submitting zero/blank shared quantity is rejected.
- Existing shipment record table still shows created records by style.
