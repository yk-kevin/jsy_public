# Quote Preview Return To Calculation Plan

## Plan Lifecycle

Status: DONE

Spec Link: `docs/compass/quote-preview-return-to-calculation/spec.md`

## Scope In

- Add a route helper for current quote-version calculation URL.
- Add the header button to `EstimateQuotePreviewPage`.
- Verify admin frontend lint.

## Scope Out

- No backend, database, or status-machine changes.

## Prompt Intake

- 2026-05-05: User requested returning from quote generation to cost calculation as previous-step navigation.

## Slices

1. Spec And Plan
   Status: DONE
   Modules: `docs/compass/quote-preview-return-to-calculation`
   Acceptance: Requirement is recorded before code changes.

2. Header Action
   Status: DONE
   Modules: `apps/tcp-erp-admin/src/pages/estimates/EstimateQuotePreviewPage.tsx`
   Acceptance: Header action navigates to cost calculation with quote version context.

3. Verification
   Status: DONE
   Modules: frontend
   Acceptance: `npm --workspace tcp-erp-admin run lint` passes.

## Verification Log

- 2026-05-05: `npm --workspace tcp-erp-admin run lint` passed.

## Risks

- This is navigation only; it intentionally does not revert generated quote state.
