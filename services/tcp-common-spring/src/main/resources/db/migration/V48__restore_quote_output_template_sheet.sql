INSERT INTO quote_cost_grid_template_sheets
  (template_version_id, sheet_name, sheet_role, sort_order)
SELECT 1, '御見積書', 'quote', 50
WHERE NOT EXISTS (
  SELECT 1
  FROM quote_cost_grid_template_sheets
  WHERE template_version_id = 1
    AND sheet_role = 'quote'
);

INSERT INTO quote_cost_grid_template_rows
  (template_sheet_id, row_key, row_no, label, sort_order)
SELECT s.template_sheet_id, 'quote', 1, '見積書', 1
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1
  AND s.sheet_role = 'quote'
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_rows r
    WHERE r.template_sheet_id = s.template_sheet_id
      AND r.row_key = 'quote'
  );

INSERT INTO quote_cost_grid_template_columns
  (template_sheet_id, column_key, column_ref, label, value_type, source_type, source_field, sort_order)
SELECT s.template_sheet_id, 'A', 'A', '見積書', 'text', 'manual', NULL, 1
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1
  AND s.sheet_role = 'quote'
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_columns c
    WHERE c.template_sheet_id = s.template_sheet_id
      AND c.column_key = 'A'
  );

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type,
   default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'quote', 'A', 'A1', 'fixed', 'text',
       '御見積書', NULL, FALSE, FALSE, 401
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1
  AND s.sheet_role = 'quote'
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_cells c
    WHERE c.template_sheet_id = s.template_sheet_id
      AND UPPER(c.cell_ref) = 'A1'
  );
