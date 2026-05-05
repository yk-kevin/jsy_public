UPDATE quote_cost_grid_template_sheets
SET sheet_name = '柄別内訳・数量テンプレート',
    sort_order = 60
WHERE template_version_id = 1
  AND sheet_role = 'style_detail_template';

DELETE FROM quote_cost_grid_template_cells
WHERE template_sheet_id IN (
  SELECT template_sheet_id
  FROM quote_cost_grid_template_sheets
  WHERE template_version_id = 1
    AND sheet_role = 'style_detail_template'
);

DELETE FROM quote_cost_grid_template_rows
WHERE template_sheet_id IN (
  SELECT template_sheet_id
  FROM quote_cost_grid_template_sheets
  WHERE template_version_id = 1
    AND sheet_role = 'style_detail_template'
);

DELETE FROM quote_cost_grid_template_columns
WHERE template_sheet_id IN (
  SELECT template_sheet_id
  FROM quote_cost_grid_template_sheets
  WHERE template_version_id = 1
    AND sheet_role = 'style_detail_template'
);

INSERT INTO quote_cost_grid_template_columns
  (template_sheet_id, column_key, column_ref, label, value_type, source_type, source_field, sort_order)
SELECT s.template_sheet_id, x.column_key, x.column_ref, x.label, x.value_type, 'manual', NULL, x.sort_order
FROM quote_cost_grid_template_sheets s
JOIN (
  SELECT 'product_code' column_key, 'A' column_ref, '商品コード' label, 'text' value_type, 1 sort_order
  UNION ALL SELECT 'product_name', 'B', '商品名', 'text', 2
  UNION ALL SELECT 'sample_submit_quantity', 'C', 'サンプル提出分', 'number', 3
  UNION ALL SELECT 'sample_spare_quantity', 'D', 'サンプル予備分', 'number', 4
  UNION ALL SELECT 'delivery_quantity', 'E', '納品数量', 'number', 5
  UNION ALL SELECT 'delivery_spare_quantity', 'F', '急変予備', 'number', 6
  UNION ALL SELECT 'production_total_quantity', 'G', '製造合計数量', 'number', 7
) x
WHERE s.template_version_id = 1
  AND s.sheet_role = 'style_detail_template';

INSERT INTO quote_cost_grid_template_rows
  (template_sheet_id, row_key, row_no, label, sort_order)
SELECT s.template_sheet_id, 'style_line_1', 1, '明細1', 1
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1
  AND s.sheet_role = 'style_detail_template';

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type,
   default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT r.template_sheet_id,
       r.row_key,
       c.column_key,
       CONCAT(c.column_ref, r.row_no),
       CASE WHEN c.column_key = 'production_total_quantity' THEN 'formula' ELSE 'input' END,
       c.value_type,
       NULL,
       CASE WHEN c.column_key = 'production_total_quantity' THEN 'C1+D1+E1+F1' ELSE NULL END,
       c.column_key <> 'production_total_quantity',
       FALSE,
       (r.sort_order * 100) + c.sort_order
FROM quote_cost_grid_template_rows r
JOIN quote_cost_grid_template_columns c ON c.template_sheet_id = r.template_sheet_id
JOIN quote_cost_grid_template_sheets s ON s.template_sheet_id = r.template_sheet_id
WHERE s.template_version_id = 1
  AND s.sheet_role = 'style_detail_template';
