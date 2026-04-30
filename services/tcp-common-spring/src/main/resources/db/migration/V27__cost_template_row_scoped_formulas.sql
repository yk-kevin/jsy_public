UPDATE quote_cost_grid_template_cells c
JOIN quote_cost_grid_template_sheets s ON s.template_sheet_id = c.template_sheet_id
JOIN quote_cost_grid_template_versions v ON v.template_version_id = s.template_version_id
SET c.formula_text = CASE
      WHEN c.row_key = 'summary' THEN 'SUM(金額)'
      ELSE '订购数量*単価'
    END,
    c.cell_role = 'formula',
    c.default_value = NULL
WHERE v.template_version_id = 1
  AND s.sheet_role = 'cost_quantity'
  AND c.column_key = 'AH';
