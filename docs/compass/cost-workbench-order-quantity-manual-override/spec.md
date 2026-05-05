# Cost Workbench Order Quantity Manual Override Spec

## Spec Lifecycle

Status: IMPLEMENTED

Start Trigger: 2026-05-05 user requested that order quantity in the estimate calculation workbench can be manually edited; template formulas only provide the first default value and become invalid once the user edits.

End Condition: In the quantity cost calculation grid, order quantity cells generated from template formulas can be edited manually, and the manual value replaces the formula for that workbook cell.

## Owner Prompt Log

- 2026-05-05: User said in the estimate calculation workbench, order quantity should be editable. The template formula is only for first auto-fill; after manual edit, the formula is disabled and the manually entered value is authoritative.

## Business Context

Order quantity starts from template logic but sales/costing users need to override it for real procurement and production assumptions. The system should preserve user overrides instead of forcing formula output.

## Canonical Rule

- Template formula provides the initial order quantity value.
- Order quantity cells remain manually editable in the workbench even when they came from a formula.
- When a user edits an order quantity cell, the workbook cell stores `rawValue` and clears `formulaText`.
- Other formula cells remain formula/read-only in this pass.

## Scope In

- Estimate calculation workbench quantity cost grid.
- Frontend cell rendering and save payload for order quantity formula cells.

## Scope Out

- No formula engine rewrite.
- No template editor behavior change.
- No backend API schema change.

## Open Questions

- None for this pass.

## Acceptance Criteria

- Order quantity cells show the calculated/manual value in an editable input.
- Editing order quantity sends manual raw value and clears formula text.
- Non-order formula cells still render as formula display.
- Frontend lint passes.
