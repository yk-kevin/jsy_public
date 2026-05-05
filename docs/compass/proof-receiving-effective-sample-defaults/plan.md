# Proof Receiving Effective Sample Defaults Plan

## Plan Lifecycle

Status: DONE

Spec Link: `docs/compass/proof-receiving-effective-sample-defaults/spec.md`

## Scope In

- Read proof receiving docs and current implementation.
- Replace single effective sample receiving form with all-style rows.
- Preserve editable values and append-only stock movement API behavior.
- Filter sales sample movement history to department/customer distribution records and default distribution date to today.
- Add customer-send behavior that carries customer from proof data and can auto-fill all remaining quantity.
- Verify with frontend typecheck and browser/API checks.

## Scope Out

- No backend schema or endpoint change.
- No movement update/delete UI.
- No customer portal behavior.

## Slices

1. Investigation
   Status: DONE
   Modules: docs, `ProofReceivingPage`, production API/client types
   Acceptance: Current single-row receiving form and stock movement endpoint are understood.

2. Frontend Defaults
   Status: DONE
   Modules: `apps/tcp-erp-admin/src/pages/proofs/ProofReceivingPage.tsx`
   Acceptance: All styles render as editable effective-sample receiving rows with shipment quantity and today's date defaults.

3. Verification
   Status: DONE
   Modules: frontend typecheck, local browser/API
   Acceptance: Typecheck passes; browser shows all rows/default values; services stay healthy.

## Prompt Intake

- 2026-05-04: User requested all-style default rows for `登记营业有效样品`, with default quantity from factory shipment quantity and date defaulting to today while editable.
- 2026-05-04: User requested `营业样品流水` only show department/customer distribution records and requested the distribution date default to today.
- 2026-05-04: User requested customer-send customer to come from prior flow data and quantity to support sending all remaining samples to customer without manual entry.

## Verification Log

- 2026-05-04: `docker exec -w /workspace/apps/tcp-erp-admin docker-tcp-erp-admin-1 sh -lc 'timeout 180 ../../node_modules/.bin/tsc --noEmit --pretty false'` passed. An earlier Docker exec channel hung and was killed before rerunning with timeout.
- 2026-05-04: Browser verified `/proofs/PR-QF-2026-0504-TOKYO-BEIJING-121334-01/receiving` shows five effective-sample receiving rows, one per style; each row defaults quantity to the factory-to-sales shipment quantity `20`, date to `2026-05-04`, and operator to the current user while remaining editable.
- 2026-05-04: `bash scripts/check-quote-proof-flow.sh QF-2026-0504-TOKYO-BEIJING-121334` passed with `errors=0 warnings=1`. The warning is existing business data state: factory has shipped to sales but no sales stock movement has been registered yet, which is the workflow this UI now prepares for.
- 2026-05-04: `docker exec -w /workspace/apps/tcp-erp-admin docker-tcp-erp-admin-1 sh -lc 'timeout 180 ../../node_modules/.bin/tsc --noEmit --pretty false'` passed for the distribution history/date changes.
- 2026-05-04: Browser verified `/proofs/PR-QF-2026-0504-TOKYO-BEIJING-121334-01/receiving` shows `样品分发 / 寄送`, defaults distribution date to `2026-05-04`, only exposes `内部分发` and `寄给客户` in the distribution type options, and keeps `营业样品流水` free of `营业收到有效样品` rows.
- 2026-05-04: `bash scripts/check-quote-proof-flow.sh QF-2026-0504-TOKYO-BEIJING-121334` passed with `errors=0 warnings=0`.
- 2026-05-04: `docker exec -w /workspace/apps/tcp-erp-admin docker-tcp-erp-admin-1 sh -lc 'timeout 300 ../../node_modules/.bin/tsc --noEmit --pretty false'` passed for customer-send carried customer and remaining-quantity behavior.
- 2026-05-04: Browser verified `/proofs/PR-QF-2026-0504-TOKYO-BEIJING-121334-01/receiving`: switching distribution type to `寄给客户` auto-populates the customer from proof data (`東京運動会北京実行委員会-121334`), disables manual customer input, defaults `剩余全部寄给客户` checked, and auto-fills quantity with the selected style's remaining available quantity (`16` in the current data).
- 2026-05-04: `bash scripts/check-quote-proof-flow.sh QF-2026-0504-TOKYO-BEIJING-121334` passed with `errors=0 warnings=0`.
