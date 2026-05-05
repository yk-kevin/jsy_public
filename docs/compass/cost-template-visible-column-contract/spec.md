# Cost Template Visible Column Contract Spec

## Spec Lifecycle

Status: IMPLEMENTED

Start Trigger: 2026-05-05 user clarified that every column in the cost calculation template must be visible in column design; if a column is deleted there, it must disappear everywhere below regardless of whether values are manual, formula-based, or auto-filled from master data.

End Condition: Cost template detail treats column design as the only source of visible grid columns and auto-filled values; no hidden business column or hidden unit-price display remains outside the column list.

## Owner Prompt Log

- 2026-05-05: User questioned where the lower-grid cost unit price comes from when it is not apparent in column design.
- 2026-05-05: User defined the rule: all columns must appear in column design; if deleted from column design, the lower grid must no longer show or use it.

## Business Context

The cost calculation template is the operational contract for what sales and costing users can see and maintain. Auto-filled master data is allowed only as the value source for an explicit column. The system must not make prices, quantities, processors, formulas, or other business fields appear as if they came from nowhere.

## Canonical Rule

- Column design is the sole visible-column source for the cost template detail grid.
- Any value auto-filled from part master data, part-local materials, sizes, print specs, processes, factories, or formulas must target an existing column.
- Deleting a column from column design removes its grid cells and stops any automatic population for that column.
- Unit price is not a hidden side effect. It is valid only when the template has an explicit unit-price column, currently represented by `source_type = part_material` and `source_field = unitPrice`.
- UI labels must make `unitPrice` understandable as cost unit price, not a generic or hidden price.

## Scope In

- Cost calculation template detail page.
- Column design source field display for unit price.
- Auto-filled processor price display in the template editor.
- Documentation of the visible-column contract.

## Scope Out

- No rewrite of the full cost calculation formula engine in this pass.
- No historical template data migration beyond label clarification.
- No change to quote document sales unit price or final estimate unit price semantics.

## Open Questions

- Future iteration must decide whether `unitPrice` should split into part default unit price, material unit price, process unit price, and manual cost unit price as separate source fields.

## Acceptance Criteria

- Lower cost template grid still renders only `sheet.columns`.
- Processor selection does not expose a unit price when the template has no explicit `unitPrice` column.
- The source-field option for `unitPrice` reads as cost unit price.
- Frontend lint passes for the touched admin app code.
