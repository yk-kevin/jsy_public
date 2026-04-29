UPDATE quote_cost_grid_template_sheets
SET sheet_name = '数量テンプレート', sort_order = 10
WHERE template_version_id = 1
  AND sheet_role = 'cost_quantity'
  AND sheet_name IN ('16200', '数量別原価計算');

UPDATE quote_cost_grid_template_cells
SET default_value = NULL,
    formula_text = NULL,
    cell_role = 'input'
WHERE template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1
      AND sheet_role = 'cost_quantity'
      AND sheet_name = '数量テンプレート'
  )
  AND row_key = 'quantity'
  AND UPPER(cell_ref) = 'L10';

DELETE FROM quote_cost_grid_template_cells
WHERE template_sheet_id IN (
  SELECT template_sheet_id
  FROM quote_cost_grid_template_sheets
  WHERE template_version_id = 1
    AND sheet_role = 'cost_quantity'
    AND sheet_name IN ('10800', '5400')
);

DELETE FROM quote_cost_grid_template_columns
WHERE template_sheet_id IN (
  SELECT template_sheet_id
  FROM quote_cost_grid_template_sheets
  WHERE template_version_id = 1
    AND sheet_role = 'cost_quantity'
    AND sheet_name IN ('10800', '5400')
);

DELETE FROM quote_cost_grid_template_rows
WHERE template_sheet_id IN (
  SELECT template_sheet_id
  FROM quote_cost_grid_template_sheets
  WHERE template_version_id = 1
    AND sheet_role = 'cost_quantity'
    AND sheet_name IN ('10800', '5400')
);

DELETE FROM quote_cost_grid_template_sheets
WHERE template_version_id = 1
  AND sheet_role = 'cost_quantity'
  AND sheet_name IN ('10800', '5400');
