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

UPDATE quote_cost_grid_template_sheets
SET sheet_name = '数量別原価計算', sort_order = 10
WHERE template_version_id = 1
  AND sheet_role = 'cost_quantity'
  AND sheet_name = '16200';

UPDATE quote_cost_grid_template_cells
SET default_value = NULL
WHERE template_sheet_id IN (
  SELECT template_sheet_id
  FROM quote_cost_grid_template_sheets
  WHERE template_version_id = 1
    AND sheet_role = 'cost_quantity'
    AND sheet_name = '数量別原価計算'
)
  AND row_key IN ('pattern', 'perPattern')
  AND column_key = 'L';
