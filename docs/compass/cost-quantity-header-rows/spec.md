# Cost Quantity Header Rows Spec

## Spec Lifecycle

Status: IMPLEMENTED

Start Trigger: 2026-05-04 user reported that the first four rows in `成本计算 Excel模板 修正版（部件・数量单价入力）` appear under the `部件` column on the estimate calculation page, although they are calculation assumptions and not parts.

End Condition: The first four quantity-sheet assumption rows are removed from templates, workbooks, formula dependencies, and visible pages. Quantity comes from the quantity sheet itself, and quote totals come from detail row amounts.

## Owner Prompt Log

- 2026-05-04: User pointed at the calculation page screenshot and clarified that `售价・利益率`, `款式数`, `各数量`, and `数量` are not `部件` values and should not be placed in the part column.
- 2026-05-04: User rejected keeping a separate `計算前提` block and requested removing it from every aspect because it was not part of the previous iteration intent.

## Business Rule

In a cost quantity sheet, rows keyed `sales`, `pattern`, `perPattern`, and `quantity` must not exist as visible or persisted rows. Quantity is represented by the sheet name/candidate quantity, not by an `L10` cell. Customer quote amount is derived from structured detail amounts, not by `L1/Y1` sales assumption cells.

## Scope In

- Remove the estimate calculation UI assumptions section.
- Remove the template master UI assumptions section.
- Delete persisted template/workbook rows and cells for `sales`, `pattern`, `perPattern`, and `quantity`.
- Rewrite formulas that depended on `L8/L10` so workbook sheets use the quantity sheet value directly.
- Generate quote quantity/unit price/total amount from sheet quantity and detail amount totals.

## Scope Out

- No redesign of the wider cost grid layout.
- No new quantity candidate workflow.

## Acceptance Criteria

- On `/estimates/:caseNo/calculation`, there is no `計算前提` block.
- Template master pages do not render a separate assumptions block.
- Template/workbook data no longer has cost quantity rows keyed `sales`, `pattern`, `perPattern`, or `quantity`.
- Current formulas no longer reference `L1`, `L8`, `L9`, `L10`, `Y1`, or `AH1` assumption cells.
- Existing workbook `QF-2026-0504-TOKYO-BEIJING-121334` reflects the cleanup.
