UPDATE quote_cost_grid_template_versions
SET template_name = '原価計算 Excelテンプレート',
    product_type = '自由入力',
    updated_at = CURRENT_TIMESTAMP
WHERE template_version_id = 1;

UPDATE quote_cost_grid_template_sheets
SET sheet_name = '原価計算テンプレート',
    sheet_role = 'cost_quantity',
    sort_order = 10
WHERE template_version_id = 1
  AND sheet_role = 'cost_quantity';

UPDATE quote_cost_grid_template_rows
SET label = '合計'
WHERE row_key = 'summary'
  AND template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'cost_quantity'
  );

INSERT INTO quote_cost_grid_template_columns
  (template_sheet_id, column_key, column_ref, label, value_type, sort_order)
SELECT s.template_sheet_id, 'Q', 'Q', '加工', 'text', 17
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity'
  AND NOT EXISTS (
    SELECT 1 FROM quote_cost_grid_template_columns c
    WHERE c.template_sheet_id = s.template_sheet_id AND c.column_key = 'Q'
  );

INSERT INTO quote_cost_grid_template_columns
  (template_sheet_id, column_key, column_ref, label, value_type, sort_order)
SELECT s.template_sheet_id, 'AR', 'AR', 'チェック', 'text', 44
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity'
  AND NOT EXISTS (
    SELECT 1 FROM quote_cost_grid_template_columns c
    WHERE c.template_sheet_id = s.template_sheet_id AND c.column_key = 'AR'
  );

UPDATE quote_cost_grid_template_columns
SET label = CASE column_key
      WHEN 'B' THEN '部材'
      WHEN 'D' THEN '材料'
      WHEN 'G' THEN '寸法'
      WHEN 'J' THEN '印刷色'
      WHEN 'Q' THEN '加工'
      WHEN 'R' THEN '加工方'
      WHEN 'Y' THEN '部材納期'
      WHEN 'AC' THEN '発注数量'
      WHEN 'AF' THEN '単価'
      WHEN 'AH' THEN '金額'
      WHEN 'AJ' THEN '備考'
      WHEN 'AR' THEN 'チェック'
      ELSE label
    END,
    value_type = CASE
      WHEN column_key IN ('AC') THEN 'number'
      WHEN column_key IN ('AF', 'AH') THEN 'money'
      ELSE 'text'
    END,
    sort_order = CASE column_key
      WHEN 'B' THEN 2
      WHEN 'D' THEN 4
      WHEN 'G' THEN 7
      WHEN 'J' THEN 10
      WHEN 'Q' THEN 17
      WHEN 'R' THEN 18
      WHEN 'Y' THEN 25
      WHEN 'AC' THEN 29
      WHEN 'AF' THEN 32
      WHEN 'AH' THEN 34
      WHEN 'AJ' THEN 36
      WHEN 'AR' THEN 44
      ELSE sort_order
    END
WHERE template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'cost_quantity'
  );

DELETE FROM quote_cost_grid_template_cells
WHERE template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'cost_quantity'
  )
  AND (
    row_key IN ('sales', 'pattern', 'perPattern', 'quantity')
    OR column_key NOT IN ('B', 'D', 'G', 'J', 'Q', 'R', 'Y', 'AC', 'AF', 'AH', 'AJ', 'AR')
  );

DELETE FROM quote_cost_grid_template_rows
WHERE template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'cost_quantity'
  )
  AND row_key IN ('sales', 'pattern', 'perPattern', 'quantity');

DELETE FROM quote_cost_grid_template_columns
WHERE template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'cost_quantity'
  )
  AND column_key NOT IN ('B', 'D', 'G', 'J', 'Q', 'R', 'Y', 'AC', 'AF', 'AH', 'AJ', 'AR');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type,
   default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT r.template_sheet_id,
       r.row_key,
       c.column_key,
       CONCAT(c.column_ref, r.row_no),
       CASE WHEN c.column_key = 'AH' THEN 'formula'
            ELSE 'input' END,
       c.value_type,
       CASE WHEN c.column_key = 'B' THEN r.label ELSE NULL END,
       CASE WHEN c.column_key = 'AH' AND r.row_key <> 'summary' THEN CONCAT('=AC', r.row_no, '*AF', r.row_no)
            WHEN c.column_key = 'AH' AND r.row_key = 'summary' THEN '=SUM(AH13:AH42)'
            ELSE NULL END,
       TRUE,
       TRUE,
       (r.sort_order * 100) + c.sort_order
FROM quote_cost_grid_template_rows r
JOIN quote_cost_grid_template_columns c ON c.template_sheet_id = r.template_sheet_id
WHERE r.template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'cost_quantity'
  )
  AND c.column_key IN ('B', 'D', 'G', 'J', 'Q', 'R', 'Y', 'AC', 'AF', 'AH', 'AJ', 'AR')
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_cells existing
    WHERE existing.template_sheet_id = r.template_sheet_id
      AND UPPER(existing.cell_ref) = UPPER(CONCAT(c.column_ref, r.row_no))
  );

UPDATE quote_cost_grid_template_cells c
SET default_value = NULL,
    formula_text = NULL,
    cell_role = 'input',
    value_type = 'number',
    editable = TRUE
WHERE c.template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'cost_quantity'
  )
  AND c.column_key = 'AC'
  AND EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_rows r
    WHERE r.template_sheet_id = c.template_sheet_id
      AND r.row_key = c.row_key
      AND r.row_key <> 'summary'
  );

UPDATE quote_cost_grid_template_cells c
SET default_value = CASE WHEN c.row_key = 'body' THEN COALESCE(NULLIF(c.default_value, ''), '228.48') ELSE NULL END,
    formula_text = NULL,
    cell_role = 'input',
    value_type = 'money',
    editable = TRUE
WHERE c.template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'cost_quantity'
  )
  AND c.column_key = 'AF'
  AND EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_rows r
    WHERE r.template_sheet_id = c.template_sheet_id
      AND r.row_key = c.row_key
      AND r.row_key <> 'summary'
  );

UPDATE quote_cost_grid_template_cells c
SET default_value = NULL,
    formula_text = CASE
      WHEN c.row_key = 'summary' THEN '=SUM(AH13:AH42)'
      ELSE CONCAT(
        '=AC',
        (SELECT MAX(r.row_no) FROM quote_cost_grid_template_rows r WHERE r.template_sheet_id = c.template_sheet_id AND r.row_key = c.row_key),
        '*AF',
        (SELECT MAX(r.row_no) FROM quote_cost_grid_template_rows r WHERE r.template_sheet_id = c.template_sheet_id AND r.row_key = c.row_key)
      )
    END,
    cell_role = 'formula',
    value_type = 'money',
    editable = TRUE
WHERE c.template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'cost_quantity'
  )
  AND c.column_key = 'AH'
  AND EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_rows r
    WHERE r.template_sheet_id = c.template_sheet_id
      AND r.row_key = c.row_key
  );

UPDATE quote_cost_grid_template_cells
SET default_value = NULL,
    formula_text = NULL,
    cell_role = 'input',
    editable = TRUE
WHERE template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'cost_quantity'
  )
  AND column_key IN ('AJ', 'AR', 'R', 'Y');

UPDATE quote_cost_grid_template_cells
SET default_value = NULL,
    formula_text = '=SUM(AH13:AH42)',
    cell_role = 'formula',
    value_type = 'money',
    editable = TRUE
WHERE template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'cost_quantity'
  )
  AND UPPER(cell_ref) = 'AH43';

UPDATE quote_cost_grid_template_sheets
SET sheet_name = '仕様書テンプレート',
    sheet_role = 'spec_template',
    sort_order = 50
WHERE template_version_id = 1
  AND sheet_role = 'quote';

UPDATE quote_cost_grid_template_rows
SET row_key = 'spec_product',
    row_no = 1,
    label = '商品名',
    sort_order = 1
WHERE row_key = 'quote'
  AND template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'spec_template'
  );

UPDATE quote_cost_grid_template_cells
SET row_key = 'spec_product',
    column_key = 'A',
    cell_role = 'input',
    value_type = 'text',
    default_value = '商品名',
    formula_text = NULL,
    editable = TRUE,
    sensitive_flag = FALSE,
    sort_order = 101
WHERE UPPER(cell_ref) = 'A1'
  AND template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'spec_template'
  );

INSERT INTO quote_cost_grid_template_sheets
  (template_version_id, sheet_name, sheet_role, sort_order)
SELECT 1, '款式明細テンプレート', 'style_detail_template', 60
WHERE NOT EXISTS (
  SELECT 1 FROM quote_cost_grid_template_sheets
  WHERE template_version_id = 1 AND sheet_role = 'style_detail_template'
);

INSERT INTO quote_cost_grid_template_sheets
  (template_version_id, sheet_name, sheet_role, sort_order)
SELECT 1, '整装内容・図案テンプレート', 'content_template', 70
WHERE NOT EXISTS (
  SELECT 1 FROM quote_cost_grid_template_sheets
  WHERE template_version_id = 1 AND sheet_role = 'content_template'
);

INSERT INTO quote_cost_grid_template_columns
  (template_sheet_id, column_key, column_ref, label, value_type, sort_order)
SELECT s.template_sheet_id, x.column_key, x.column_ref, x.label, x.value_type, x.sort_order
FROM quote_cost_grid_template_sheets s
JOIN (
  SELECT 'A' column_key, 'A' column_ref, '入力フィールド' label, 'text' value_type, 1 sort_order
  UNION ALL SELECT 'B', 'B', '入力タイプ', 'text', 2
  UNION ALL SELECT 'C', 'C', '画像枠', 'text', 3
  UNION ALL SELECT 'D', 'D', '必須', 'text', 4
  UNION ALL SELECT 'E', 'E', '備考', 'text', 5
) x
WHERE s.template_version_id = 1
  AND s.sheet_role IN ('spec_template', 'style_detail_template', 'content_template')
  AND NOT EXISTS (
    SELECT 1 FROM quote_cost_grid_template_columns c
    WHERE c.template_sheet_id = s.template_sheet_id AND c.column_key = x.column_key
  );

UPDATE quote_cost_grid_template_columns c
SET label = CASE c.column_key
      WHEN 'A' THEN '入力フィールド'
      WHEN 'B' THEN '入力タイプ'
      WHEN 'C' THEN '画像枠'
      WHEN 'D' THEN '必須'
      WHEN 'E' THEN '備考'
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
    SELECT 1
    FROM quote_cost_grid_template_sheets s
    WHERE s.template_sheet_id = c.template_sheet_id
      AND s.template_version_id = 1
      AND s.sheet_role IN ('spec_template', 'style_detail_template', 'content_template')
  );

INSERT INTO quote_cost_grid_template_rows
  (template_sheet_id, row_key, row_no, label, sort_order)
SELECT s.template_sheet_id, x.row_key, x.row_no, x.label, x.sort_order
FROM quote_cost_grid_template_sheets s
JOIN (
  SELECT 'spec_product' row_key, 1 row_no, '商品名' label, 1 sort_order, 'spec_template' sheet_role
  UNION ALL SELECT 'spec_main_image', 2, '商品画像', 2, 'spec_template'
  UNION ALL SELECT 'spec_body', 3, '本体仕様', 3, 'spec_template'
  UNION ALL SELECT 'spec_packaging', 4, '包装仕様', 4, 'spec_template'
  UNION ALL SELECT 'style_code', 1, '款式コード', 1, 'style_detail_template'
  UNION ALL SELECT 'style_name', 2, '款式名', 2, 'style_detail_template'
  UNION ALL SELECT 'style_quantity', 3, '数量', 3, 'style_detail_template'
  UNION ALL SELECT 'style_image', 4, '款式画像', 4, 'style_detail_template'
  UNION ALL SELECT 'content_name', 1, 'テンプレート名', 1, 'content_template'
  UNION ALL SELECT 'content_type', 2, '内容タイプ', 2, 'content_template'
  UNION ALL SELECT 'content_body', 3, '入力内容', 3, 'content_template'
  UNION ALL SELECT 'content_image', 4, '図案画像', 4, 'content_template'
) x ON x.sheet_role = s.sheet_role
WHERE s.template_version_id = 1
  AND NOT EXISTS (
    SELECT 1 FROM quote_cost_grid_template_rows r
    WHERE r.template_sheet_id = s.template_sheet_id AND r.row_key = x.row_key
  );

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
         WHEN c.column_key = 'B' AND r.row_key LIKE '%image%' THEN 'image'
         WHEN c.column_key = 'B' AND r.row_key = 'content_type' THEN 'select:text/image/table'
         WHEN c.column_key = 'B' THEN 'text'
         ELSE NULL
       END,
       NULL,
       TRUE,
       FALSE,
       (r.sort_order * 100) + c.sort_order
FROM quote_cost_grid_template_rows r
JOIN quote_cost_grid_template_columns c ON c.template_sheet_id = r.template_sheet_id
JOIN quote_cost_grid_template_sheets s ON s.template_sheet_id = r.template_sheet_id
WHERE s.template_version_id = 1
  AND s.sheet_role IN ('spec_template', 'style_detail_template', 'content_template')
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_cells existing
    WHERE existing.template_sheet_id = r.template_sheet_id
      AND UPPER(existing.cell_ref) = UPPER(CONCAT(c.column_ref, r.row_no))
  );
