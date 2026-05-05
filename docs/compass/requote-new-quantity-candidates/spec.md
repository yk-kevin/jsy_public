# Requote New Quantity Candidates Spec

## Spec Lifecycle

Status: IMPLEMENTED

Start Trigger: 2026-05-05 user reported that when creating a second quote round with no old quantities selected and a new quantity `1100`, the second round still shows old candidates `1,000 / 3,000 / 5,000`.

End Condition: Requote quantity candidates are exactly the selected old quantities plus newly entered quantities. If no old quantities are selected, only the new quantities carry into the next quote round.

## Owner Prompt Log

- 2026-05-05: User described the failing case: unselect all `1,000 / 3,000 / 5,000`, enter `1100`, then second round should show only `1100`.
- 2026-05-05: User reported the bug still appears on `DEMO-20260505-002`: the second round data exists as `1100`, but the workbench header still shows `1,000 / 3,000 / 5,000`.

## Business Context

Customer feedback can narrow or replace the quantity candidates used for the next quote round. An empty old-quantity selection means "carry none forward", not "carry all forward".

## Canonical Rule

- Selected source quantities are explicit. `[]` means no source quantities.
- Additional quantities are added after normalization and de-duplication.
- The next quote round must reject an empty final quantity list.
- Case summary quantity candidates must sync to the current quote round after a requote is created.
- Any copied grid workbook for the new round must be created from the new round quantity list.
- The workbench UI must display current quote round quantities first. Case-level quantity candidates are only a fallback because they can be stale on existing demo data.

## Scope In

- Quote feedback `change` handling.
- Manual create quote version endpoint with selected/additional quantities.
- Case quantity candidate synchronization after new quote round creation.
- Workbench quantity candidate display precedence.

## Scope Out

- No migration for historical quote rounds.
- No UI redesign of the feedback panel.

## Open Questions

- None for this pass.

## Acceptance Criteria

- Requote with `sourceQuantities=[]` and `additionalQuantities=[1100]` creates current quote round quantity candidates `[1100]`.
- The case summary `expected_quantity_candidates` is updated to `1100`.
- The workbench header shows `1100` for the current quote round even when the case summary still has stale old candidates.
- Existing behavior still carries all old quantities only when `sourceQuantities` is omitted/null.
- Backend compile passes.
