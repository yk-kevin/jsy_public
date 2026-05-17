UPDATE quote_cost_grid_template_cells c
SET formula_text = CASE
      WHEN c.row_key = 'summary' THEN 'SUM(金額)'
      ELSE '発注数量*単価'
    END,
    cell_role = 'formula',
    default_value = NULL
WHERE c.column_key = 'AH'
  AND EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_sheets s
    JOIN quote_cost_grid_template_versions v ON v.template_version_id = s.template_version_id
    WHERE s.template_sheet_id = c.template_sheet_id
      AND v.template_version_id = 1
      AND s.sheet_role = 'cost_quantity'
  );
