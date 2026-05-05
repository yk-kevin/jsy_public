# Cost Workbench Order Quantity Manual Override Plan

## Plan Lifecycle

Status: DONE

Spec Link: `docs/compass/cost-workbench-order-quantity-manual-override/spec.md`

## Scope In

- Identify order quantity grid columns by source field and labels.
- Allow formula-derived order quantity cells to render as manual inputs.
- Clear formula text on order quantity manual save.
- Verify admin frontend lint.

## Scope Out

- No backend migration or API change.
- No broad unlock of formula cells.

## Prompt Intake

- 2026-05-05: User requested manual override for order quantity in the estimate calculation workbench.

## Slices

1. Spec And Plan
   Status: DONE
   Modules: `docs/compass/cost-workbench-order-quantity-manual-override`
   Acceptance: Requirement is recorded before code changes.

2. Frontend Cell Override
   Status: DONE
   Modules: `apps/tcp-erp-admin/src/pages/estimates/EstimateCalculationPage.tsx`
   Acceptance: Order quantity formula cells are editable and save as raw values.

3. Verification
   Status: DONE
   Modules: frontend
   Acceptance: `npm --workspace tcp-erp-admin run lint` passes.

## Verification Log

- 2026-05-05: `npm --workspace tcp-erp-admin run lint` passed.
- 2026-05-05: Local DB inspection confirmed order quantity workbook cells can have `cell_role=formula` and `editable=0`; frontend override now allows only order quantity formula cells to bypass that flag for manual entry.

## Risks

- Users may expect other formula columns to be manually editable later; this pass intentionally keeps the scope to order quantity only.
