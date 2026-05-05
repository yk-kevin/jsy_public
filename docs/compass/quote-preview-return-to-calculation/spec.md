# Quote Preview Return To Calculation Spec

## Spec Lifecycle

Status: IMPLEMENTED

Start Trigger: 2026-05-05 user requested a top-right button on the estimate quote generation page to return to cost calculation, meaning return to the previous step.

End Condition: The estimate quote generation page has a visible header action that navigates back to the current quote round's cost calculation workbench.

## Owner Prompt Log

- 2026-05-05: User requested adding `退回原价计算` on the quote preview generation page.

## Business Context

The core quote flow is cost calculation -> quote document generation. Users may discover quote document content needs cost-grid changes and should be able to return to the cost calculation workbench without navigating through the list.

## Scope In

- Estimate quote generation page header action.
- Preserve current `quoteVersionId` when navigating back to calculation.

## Scope Out

- No status rollback or workflow state mutation.
- No quote document deletion.
- No backend API change.

## Open Questions

- None for this pass.

## Acceptance Criteria

- Header shows `退回原价计算`.
- Clicking it navigates to `/estimates/:id/calculation` with current `quoteVersionId` when available.
- Existing save and generate actions remain.
- Frontend lint passes.
