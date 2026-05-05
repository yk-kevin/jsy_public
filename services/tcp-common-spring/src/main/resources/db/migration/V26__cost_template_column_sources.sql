ALTER TABLE quote_cost_grid_template_columns
  ADD COLUMN source_type VARCHAR(40) NOT NULL DEFAULT 'manual';

ALTER TABLE quote_cost_grid_template_columns
  ADD COLUMN source_field VARCHAR(120) NULL;

UPDATE quote_cost_grid_template_columns c
SET source_type = CASE c.column_key
      WHEN 'B' THEN 'part_material'
      WHEN 'D' THEN 'part_material'
      WHEN 'G' THEN 'part_material'
      WHEN 'J' THEN 'part_material'
      WHEN 'Q' THEN 'part_material'
      WHEN 'R' THEN 'part_material'
      WHEN 'AC' THEN 'part_material'
      WHEN 'AF' THEN 'part_material'
      WHEN 'AH' THEN 'formula'
      ELSE 'manual'
    END,
    source_field = CASE c.column_key
      WHEN 'B' THEN 'partName'
      WHEN 'D' THEN 'materialName'
      WHEN 'G' THEN 'size'
      WHEN 'J' THEN 'print'
      WHEN 'Q' THEN 'process'
      WHEN 'R' THEN 'processor'
      WHEN 'AC' THEN 'orderQtyFormula'
      WHEN 'AF' THEN 'unitPrice'
      ELSE NULL
    END
WHERE EXISTS (
  SELECT 1
  FROM quote_cost_grid_template_sheets s
  WHERE s.template_sheet_id = c.template_sheet_id
    AND s.template_version_id = 1
    AND s.sheet_role = 'cost_quantity'
);
