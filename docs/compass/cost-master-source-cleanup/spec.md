# Cost Master Source Cleanup Spec

## Spec Lifecycle

Status: IMPLEMENTED

Start Trigger: 2026-05-04 user asked to inspect whether the cost calculation template uses supplier-price data or factory/supplier master data, then delete the redundant frontend, backend, and database pieces cleanly.

End Condition: The canonical price source for cost grid templates is documented and enforced; the redundant master data path is either removed after confirmation or explicitly retained with a reason; verification is recorded in the paired plan.

## Owner Prompt Log

- 2026-05-04: User observed possible duplication between `供应商単価` and `工場・仕入先マスタ`, and requested keeping only whichever source the current cost template truly uses while deleting redundant frontend, backend, and database items.

## Business Context

The cost grid template must have one clear source of truth for unit price values. The current template editor and workbook must not require users to maintain the same price in two different master pages.

## Current Findings

- Cost template version `3` has the quantity sheet unit price column `AF` configured as `source_type = part_material` and `source_field = unitPrice`.
- The template editor resolves `part_material.unitPrice` from the selected `PlatformPartMaterialOption` processor/default price path.
- `platform_part_material_options.default_unit_price` remains the core default price field shown on the `部件×材料` master page.
- `platform_supplier_prices` is a second price table. It feeds the standalone `供应商単価` page, legacy cost sheet `supplierPriceId` behavior, and processor `priceOptions` returned by the part-material API.
- `platform_factories` is not redundant price data. It is the factory/supplier identity table used by factory master, proof handoff, production instructions, delivery/purchase receiving, and processor selection.
- Local DB inspection found no current `quote_cost_sheet_rows` or `quote_cost_grid_workbook_cells` rows with `supplier_price_id` or `supplier_id` populated.

## Canonical Direction

Use `部件×材料` as the canonical cost-template price master:

- Keep `platform_part_material_options.default_unit_price`.
- Keep `platform_part_material_processors` and `platform_factories` for processor/factory identity.
- Do not delete `工場・仕入先マスタ`.
- Candidate for removal: the separate `供应商単価` feature and `platform_supplier_prices` persistence path, if the user confirms removing the legacy supplier-price behavior.

## Scope In

- Document the source-of-truth decision.
- Remove redundant supplier-price frontend route/menu/page and quick-add UI after confirmation.
- Remove supplier-price API client methods/types only when no surviving API contract needs them.
- Remove platform supplier-price endpoints and related DTOs after replacing part-material processor price resolution.
- Add a forward migration to clean database columns/table after preserving any needed historical values.

## Scope Out

- Do not delete `platform_factories` or the `工場・仕入先マスタ` page.
- Do not delete proof, production, delivery, or factory routing references to factory IDs.
- Do not rewrite unrelated cost formula behavior or template layout.

## Open Questions

- None for this implementation pass.

## Acceptance Criteria

- Cost template unit price values continue to come from the `部件×材料` source.
- Factory/supplier master data remains available for factory and processor identity.
- If removal is confirmed, no user-facing menu, route, API client method, backend endpoint, or live database structure remains for standalone supplier prices.
- Backend tests and frontend type checks pass for the touched modules.
