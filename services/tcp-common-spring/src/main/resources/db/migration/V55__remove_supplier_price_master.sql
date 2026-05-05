-- Cost templates now use the part-material default unit price as the canonical source.
-- Preserve the latest active supplier price on the part-material option before dropping
-- the separate supplier-price relationship.
UPDATE platform_part_material_options o
SET default_unit_price = (
  SELECT latest.unit_price
  FROM (
    SELECT p.part_material_option_id, p.unit_price, p.valid_from, p.supplier_price_id
    FROM platform_supplier_prices p
    WHERE p.status = 'ACTIVE'
      AND p.part_material_option_id IS NOT NULL
      AND (p.valid_from IS NULL OR p.valid_from <= CURRENT_DATE)
      AND (p.valid_to IS NULL OR p.valid_to >= CURRENT_DATE)
  ) latest
  WHERE latest.part_material_option_id = o.option_id
  ORDER BY latest.valid_from DESC, latest.supplier_price_id DESC
  LIMIT 1
)
WHERE EXISTS (
  SELECT 1
  FROM platform_supplier_prices p
  WHERE p.part_material_option_id = o.option_id
    AND p.status = 'ACTIVE'
    AND (p.valid_from IS NULL OR p.valid_from <= CURRENT_DATE)
    AND (p.valid_to IS NULL OR p.valid_to >= CURRENT_DATE)
);

ALTER TABLE quote_cost_sheet_rows DROP COLUMN supplier_price_id;
ALTER TABLE quote_cost_grid_workbook_cells DROP COLUMN supplier_price_id;
ALTER TABLE quote_cost_grid_workbook_cells DROP COLUMN supplier_id;

DROP TABLE platform_supplier_prices;
