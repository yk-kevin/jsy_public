# Remove Inherit Previous Values Button Spec

## Spec Lifecycle

Status: IMPLEMENTED

Start Trigger: 2026-05-05 user circled the `上一輪の値を取り込む` button in the estimate calculation workbench and requested deleting it.

End Condition: The estimate calculation workbench no longer exposes the previous-round value import button.

## Owner Prompt Log

- 2026-05-05: User requested removing the circled `上一輪の値を取り込む` button.

## Business Context

Requote rounds should be controlled by selected quantity candidates and explicit cell edits. A one-click previous-round value import can accidentally overwrite current-round costing assumptions, so it should not be shown in this UI.

## Scope In

- Estimate calculation workbench header action area.

## Scope Out

- No backend endpoint removal.
- No API client removal.
- No change to automatic template inheritance when a new round is created.

## Open Questions

- None for this pass.

## Acceptance Criteria

- `上一輪の値を取り込む` no longer appears in the cost calculation card.
- Existing template selection, reload, and create calculation buttons remain.
- Frontend lint passes.
