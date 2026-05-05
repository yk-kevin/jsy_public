UPDATE quote_cost_grid_template_sheets
SET sheet_name = 'セット内容・図柄テンプレート',
    sort_order = 70
WHERE sheet_role = 'content_template';

UPDATE quote_cost_grid_workbook_sheets
SET sheet_name = 'セット内容・図柄',
    sort_order = 70
WHERE sheet_role = 'content_template';

INSERT INTO quote_cost_grid_template_columns
  (template_sheet_id, column_key, column_ref, label, value_type, sort_order)
SELECT s.template_sheet_id, x.column_key, x.column_ref, x.label, 'text', x.sort_order
FROM quote_cost_grid_template_sheets s
JOIN (
  SELECT 'A' column_key, 'A' column_ref, '入力フィールド' label, 1 sort_order
  UNION ALL SELECT 'B', 'B', '入力タイプ', 2
  UNION ALL SELECT 'C', 'C', '画像枠', 3
  UNION ALL SELECT 'D', 'D', '必須', 4
  UNION ALL SELECT 'E', 'E', '入力値', 5
) x
WHERE s.sheet_role = 'content_template'
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_columns c
    WHERE c.template_sheet_id = s.template_sheet_id
      AND c.column_key = x.column_key
  );

UPDATE quote_cost_grid_template_columns c
SET label = CASE c.column_key
      WHEN 'A' THEN '入力フィールド'
      WHEN 'B' THEN '入力タイプ'
      WHEN 'C' THEN '画像枠'
      WHEN 'D' THEN '必須'
      WHEN 'E' THEN '入力値'
      ELSE label
    END,
    value_type = 'text',
    sort_order = CASE c.column_key
      WHEN 'A' THEN 1
      WHEN 'B' THEN 2
      WHEN 'C' THEN 3
      WHEN 'D' THEN 4
      WHEN 'E' THEN 5
      ELSE sort_order
    END
WHERE c.column_key IN ('A', 'B', 'C', 'D', 'E')
  AND EXISTS (
    SELECT 1 FROM quote_cost_grid_template_sheets s
    WHERE s.template_sheet_id = c.template_sheet_id
      AND s.sheet_role = 'content_template'
  );

DELETE FROM quote_cost_grid_template_cells
WHERE template_sheet_id IN (
  SELECT template_sheet_id FROM quote_cost_grid_template_sheets WHERE sheet_role = 'content_template'
);

DELETE FROM quote_cost_grid_template_rows
WHERE template_sheet_id IN (
  SELECT template_sheet_id FROM quote_cost_grid_template_sheets WHERE sheet_role = 'content_template'
);

INSERT INTO quote_cost_grid_template_rows
  (template_sheet_id, row_key, row_no, label, sort_order)
SELECT s.template_sheet_id, 'set_content_pattern_files', 1, 'セット内容 / 図柄', 1
FROM quote_cost_grid_template_sheets s
WHERE s.sheet_role = 'content_template';

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type,
   default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT r.template_sheet_id,
       r.row_key,
       c.column_key,
       CONCAT(c.column_ref, r.row_no),
       'input',
       c.value_type,
       CASE
         WHEN c.column_key = 'A' THEN r.label
         WHEN c.column_key = 'B' THEN 'file'
         ELSE NULL
       END,
       NULL,
       TRUE,
       FALSE,
       (r.sort_order * 100) + c.sort_order
FROM quote_cost_grid_template_rows r
JOIN quote_cost_grid_template_columns c ON c.template_sheet_id = r.template_sheet_id
JOIN quote_cost_grid_template_sheets s ON s.template_sheet_id = r.template_sheet_id
WHERE s.sheet_role = 'content_template'
  AND c.column_key IN ('A', 'B', 'C', 'D', 'E');

INSERT INTO quote_cost_grid_workbook_columns
  (workbook_sheet_id, column_key, column_ref, label, value_type, sort_order)
SELECT s.workbook_sheet_id, x.column_key, x.column_ref, x.label, 'text', x.sort_order
FROM quote_cost_grid_workbook_sheets s
JOIN (
  SELECT 'A' column_key, 'A' column_ref, '入力フィールド' label, 1 sort_order
  UNION ALL SELECT 'B', 'B', '入力タイプ', 2
  UNION ALL SELECT 'C', 'C', '画像枠', 3
  UNION ALL SELECT 'D', 'D', '必須', 4
  UNION ALL SELECT 'E', 'E', '入力値', 5
) x
WHERE s.sheet_role = 'content_template'
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_workbook_columns c
    WHERE c.workbook_sheet_id = s.workbook_sheet_id
      AND c.column_key = x.column_key
  );

UPDATE quote_cost_grid_workbook_columns c
SET label = CASE c.column_key
      WHEN 'A' THEN '入力フィールド'
      WHEN 'B' THEN '入力タイプ'
      WHEN 'C' THEN '画像枠'
      WHEN 'D' THEN '必須'
      WHEN 'E' THEN '入力値'
      ELSE label
    END,
    value_type = 'text',
    sort_order = CASE c.column_key
      WHEN 'A' THEN 1
      WHEN 'B' THEN 2
      WHEN 'C' THEN 3
      WHEN 'D' THEN 4
      WHEN 'E' THEN 5
      ELSE sort_order
    END
WHERE c.column_key IN ('A', 'B', 'C', 'D', 'E')
  AND EXISTS (
    SELECT 1 FROM quote_cost_grid_workbook_sheets s
    WHERE s.workbook_sheet_id = c.workbook_sheet_id
      AND s.sheet_role = 'content_template'
  );

DELETE FROM quote_cost_grid_workbook_cells
WHERE workbook_sheet_id IN (
  SELECT workbook_sheet_id FROM quote_cost_grid_workbook_sheets WHERE sheet_role = 'content_template'
);

DELETE FROM quote_cost_grid_workbook_rows
WHERE workbook_sheet_id IN (
  SELECT workbook_sheet_id FROM quote_cost_grid_workbook_sheets WHERE sheet_role = 'content_template'
);

INSERT INTO quote_cost_grid_workbook_rows
  (workbook_sheet_id, row_key, row_no, label, sort_order)
SELECT s.workbook_sheet_id, 'set_content_pattern_files', 1, 'セット内容 / 図柄', 1
FROM quote_cost_grid_workbook_sheets s
WHERE s.sheet_role = 'content_template';

INSERT INTO quote_cost_grid_workbook_cells
  (workbook_sheet_id, row_key, column_key, cell_ref, cell_role, value_type,
   raw_value, formula_text, calculated_value, error_message, editable, sensitive_flag, overridden, sort_order)
SELECT r.workbook_sheet_id,
       r.row_key,
       c.column_key,
       CONCAT(c.column_ref, r.row_no),
       'input',
       c.value_type,
       CASE
         WHEN c.column_key = 'A' THEN r.label
         WHEN c.column_key = 'B' THEN 'file'
         ELSE NULL
       END,
       NULL,
       NULL,
       NULL,
       TRUE,
       FALSE,
       FALSE,
       (r.sort_order * 100) + c.sort_order
FROM quote_cost_grid_workbook_rows r
JOIN quote_cost_grid_workbook_columns c ON c.workbook_sheet_id = r.workbook_sheet_id
JOIN quote_cost_grid_workbook_sheets s ON s.workbook_sheet_id = r.workbook_sheet_id
WHERE s.sheet_role = 'content_template'
  AND c.column_key IN ('A', 'B', 'C', 'D', 'E');
