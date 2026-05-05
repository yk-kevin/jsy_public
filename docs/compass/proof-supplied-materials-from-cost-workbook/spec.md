# Proof Supplied Materials From Cost Workbook Spec

## Spec Lifecycle

Status: IMPLEMENTED

Start Trigger: 2026-05-05 user requested that factory-page supplied materials be automatically obtained from the current quote round's quantity cost calculation.

End Condition: Opening the factory production page initializes supplied materials from the current quote round's first quantity cost sheet: part names from the first part column excluding body, order targets from the order-target/processor column, and consumption quantity from the sum of current sample production quantities.

## Owner Prompt Log

- 2026-05-05: User pointed to `工厂生产・发货` / `支給資材` and requested direct automatic fetch from the case's cost calculation.
- 2026-05-05: User defined the source as the current quote round's `按数量成本计算`, first part column, excluding `本体`.
- 2026-05-05: User requested fetching both `部件名字` and `订购对象`.
- 2026-05-05: User requested default consumption quantity as the sum of this round's per-style sample production quantities.
- 2026-05-05: User requested removing the planned date from the supplied-material form, and filling detail from the same cost-calculation part row's later values such as size.
- 2026-05-05: User found rows such as `セット代` and `検品代` were not derived even though they have quantity and amount, and requested bringing all such cost-bearing part rows.

## Business Context

Supplied materials are prepared by the factory/operations side after proof production is shared to factory. The source of required non-body parts is already structured in the quote cost workbook, so the factory page should not require users to retype the same material targets.

## Canonical Rule

- Source workbook is the latest/current quote version for the proof's case.
- Source sheet is the first `cost_quantity` workbook sheet by sheet sort order in that current quote version.
- Source rows use column `B` / source field `partName` for `部件名字`.
- Source order target uses column `R` / source field `processor` as `订购对象` when it is meaningful.
- Source quantity uses column `AC` / source field `orderQtyFormula`.
- Source amount uses column `AH` / formula `金額`.
- Rows with empty part name, `0`, `合計`, or `本体` are excluded.
- Rows are included when `订购数量 > 0` and `金額 > 0`; a blank or `0` order target must not exclude a row.
- If saved supplied-material rows already exist for the proof request, saved rows are authoritative.
- If saved rows have blank detail text, the read response may supplement display detail from the current cost workbook row without persisting it automatically.
- If no saved rows exist, the backend returns derived rows. Derived rows are not persisted until the user saves them.
- Default consumption quantity is `sum(saved producedQuantity if present, otherwise plannedQuantity)` across all sample styles in the current proof request.
- The factory page does not show planned dates for supplied materials.
- Derived `详细` is built from the same cost workbook row's later descriptive values: material, size, print color, process, part delivery, order quantity, unit price, and amount.

## Scope In

- Add structured `order_target` to proof supplied materials.
- Backend derivation from current quote cost workbook.
- Factory page form display/save of `订购对象`.
- Factory page removes planned-date editing for supplied materials.
- API client type update.

## Scope Out

- No automatic refresh after the user has saved supplied-material rows.
- No quote workbook UI changes.
- No cross-service HTTP call; production reads shared structured DB tables.

## Acceptance Criteria

- For a proof whose current quote quantity sheet contains `台紙 / 資料`, `取説 / 資料`, `OPP / 城北商会`, `セット代`, and `検品代`, the factory page shows those rows in `支給資材`.
- `本体` is not included.
- Rows without an actionable order target are still included when they have positive order quantity and amount.
- Each derived row's quantity equals the sum of per-style sample production quantities for this proof request.
- Saving the form persists `部件名字`, `订购对象`, quantity, detail text, and checked flag.
- Derived rows show cost-row descriptive details such as material, size, print color, process, part delivery, order quantity, unit price, and amount when those values exist.
