INSERT INTO quote_cost_grid_template_columns
  (template_sheet_id, column_key, column_ref, label, value_type, source_type, source_field, sort_order)
SELECT s.template_sheet_id, x.column_key, x.column_ref, x.label, x.value_type, x.source_type, x.source_field, x.sort_order
FROM quote_cost_grid_template_sheets s
JOIN (
  SELECT 'L' column_key, 'L' column_ref, '数量/単価' label, 'number' value_type, 'manual' source_type, NULL source_field, 12 sort_order
  UNION ALL SELECT 'R', 'R', '別途費用', 'money', 'manual', NULL, 18
  UNION ALL SELECT 'AA', 'AA', '原価単価', 'money', 'formula', NULL, 27
) x
WHERE s.template_version_id = 1
  AND s.sheet_role = 'cost_quantity'
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_columns c
    WHERE c.template_sheet_id = s.template_sheet_id
      AND c.column_key = x.column_key
  );

INSERT INTO quote_cost_grid_template_rows
  (template_sheet_id, row_key, row_no, label, sort_order)
SELECT s.template_sheet_id, x.row_key, x.row_no, x.label, x.sort_order
FROM quote_cost_grid_template_sheets s
JOIN (
  SELECT 'sales' row_key, 1 row_no, '売価・利益率' label, 1 sort_order
  UNION ALL SELECT 'pattern', 8, '柄数', 8
  UNION ALL SELECT 'perPattern', 9, '各数量', 9
  UNION ALL SELECT 'quantity', 10, '数量', 10
) x
WHERE s.template_version_id = 1
  AND s.sheet_role = 'cost_quantity'
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_rows r
    WHERE r.template_sheet_id = s.template_sheet_id
      AND r.row_key = x.row_key
  );

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type,
   default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, x.row_key, x.column_key, x.cell_ref, x.cell_role, x.value_type,
       x.default_value, x.formula_text, x.editable, TRUE, x.sort_order
FROM quote_cost_grid_template_sheets s
JOIN (
  SELECT 'sales' row_key, 'L' column_key, 'L1' cell_ref, 'input' cell_role, 'money' value_type, '355' default_value, NULL formula_text, TRUE editable, 1 sort_order
  UNION ALL SELECT 'sales', 'R', 'R1', 'input', 'money', '0', NULL, TRUE, 2
  UNION ALL SELECT 'sales', 'Y', 'Y1', 'formula', 'money', NULL, '=L10*L1+R1', FALSE, 3
  UNION ALL SELECT 'sales', 'AH', 'AH1', 'formula', 'percent', NULL, '=(Y1-AJ43)/Y1', FALSE, 4
  UNION ALL SELECT 'pattern', 'L', 'L8', 'input', 'number', NULL, NULL, TRUE, 8
  UNION ALL SELECT 'perPattern', 'L', 'L9', 'input', 'number', NULL, NULL, TRUE, 9
  UNION ALL SELECT 'quantity', 'L', 'L10', 'input', 'number', NULL, NULL, TRUE, 10
  UNION ALL SELECT 'summary', 'AA', 'AA43', 'formula', 'money', NULL, '=AJ43/L10', FALSE, 45
) x
WHERE s.template_version_id = 1
  AND s.sheet_role = 'cost_quantity'
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_cells c
    WHERE c.template_sheet_id = s.template_sheet_id
      AND UPPER(c.cell_ref) = UPPER(x.cell_ref)
  );
