UPDATE quote_cost_grid_template_cells c
SET default_value = NULL,
    formula_text = (
      SELECT r.order_qty_formula
      FROM quote_cost_grid_template_rows r
      WHERE r.template_sheet_id = c.template_sheet_id
        AND r.row_key = c.row_key
    ),
    cell_role = 'formula',
    value_type = 'number'
WHERE c.column_key = 'AC'
  AND EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_sheets s
    JOIN quote_cost_grid_template_rows r
      ON r.template_sheet_id = c.template_sheet_id
     AND r.row_key = c.row_key
    WHERE s.template_sheet_id = c.template_sheet_id
      AND s.template_version_id = 1
      AND s.sheet_role = 'cost_quantity'
      AND r.order_qty_formula IS NOT NULL
      AND r.order_qty_formula <> ''
  );

UPDATE quote_cost_grid_template_cells c
SET default_value = NULL,
    formula_text = CASE c.row_key
      WHEN 'setFee' THEN '=AC13'
      WHEN 'inspection' THEN '=AC30'
      WHEN 'domesticFreight' THEN '=L10/100'
      ELSE formula_text
    END,
    cell_role = 'formula',
    value_type = 'number'
WHERE c.column_key = 'AC'
  AND c.row_key IN ('setFee', 'inspection', 'domesticFreight')
  AND EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_sheets s
    WHERE s.template_sheet_id = c.template_sheet_id
      AND s.template_version_id = 1
      AND s.sheet_role = 'cost_quantity'
  );
