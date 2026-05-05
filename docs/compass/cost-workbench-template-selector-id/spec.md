# Cost Workbench Template Selector ID Spec

## Spec Lifecycle

Status: IMPLEMENTED

Start Trigger: 2026-05-05 user noted that template names can repeat, so the estimate calculation workbench template dropdown must include the template ID.

End Condition: Users can distinguish duplicate cost calculation templates in the estimate calculation workbench selector and current-template display by seeing the template version ID.

## Owner Prompt Log

- 2026-05-05: User requested adding template ID to the estimate calculation workbench template dropdown because template names are no longer guaranteed unique.

## Business Context

Cost grid template names are editable and may be duplicated across copies or versions. The operational identifier for selecting a template is `templateVersionId`, so the UI must expose it anywhere users make or inspect a template selection.

## Scope In

- Estimate calculation workbench template selector.
- Current selected template tag.
- Quote round binding summary template display.

## Scope Out

- No backend API change.
- No template naming uniqueness constraint.
- No migration or historical data update.

## Open Questions

- None for this pass.

## Acceptance Criteria

- Template dropdown options include `ID:<templateVersionId>`.
- The current template display includes the same ID-bearing label.
- Frontend lint passes.
