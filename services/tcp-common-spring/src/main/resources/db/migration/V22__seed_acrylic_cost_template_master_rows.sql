UPDATE platform_materials
SET material_name = 'OPP #40 クリアヘッダー袋 CH-17',
    material_category = '包装',
    default_unit = '枚',
    updated_at = CURRENT_TIMESTAMP
WHERE material_code = 'MAT-OPP-40';

INSERT INTO platform_parts (part_code, part_name, sort_order, status, remark)
SELECT 'PART-INSTRUCTION', '取説', 30, 'ACTIVE', 'アクリルスタンド原価計算テンプレート初期部材'
WHERE NOT EXISTS (SELECT 1 FROM platform_parts WHERE part_code = 'PART-INSTRUCTION');

INSERT INTO platform_parts (part_code, part_name, sort_order, status, remark)
SELECT 'PART-CERTIFICATE', '証紙', 40, 'ACTIVE', 'アクリルスタンド原価計算テンプレート初期部材'
WHERE NOT EXISTS (SELECT 1 FROM platform_parts WHERE part_code = 'PART-CERTIFICATE');

INSERT INTO platform_parts (part_code, part_name, sort_order, status, remark)
SELECT 'PART-SET-FEE', 'セット代', 50, 'ACTIVE', 'アクリルスタンド原価計算テンプレート初期部材'
WHERE NOT EXISTS (SELECT 1 FROM platform_parts WHERE part_code = 'PART-SET-FEE');

INSERT INTO platform_parts (part_code, part_name, sort_order, status, remark)
SELECT 'PART-INSPECTION', '検品代', 60, 'ACTIVE', 'アクリルスタンド原価計算テンプレート初期部材'
WHERE NOT EXISTS (SELECT 1 FROM platform_parts WHERE part_code = 'PART-INSPECTION');

INSERT INTO platform_parts (part_code, part_name, sort_order, status, remark)
SELECT 'PART-MASTER-SEAL', 'マスターシール', 70, 'ACTIVE', 'アクリルスタンド原価計算テンプレート初期部材'
WHERE NOT EXISTS (SELECT 1 FROM platform_parts WHERE part_code = 'PART-MASTER-SEAL');

INSERT INTO platform_parts (part_code, part_name, sort_order, status, remark)
SELECT 'PART-CARTON-SEAL', 'カートンシール', 80, 'ACTIVE', 'アクリルスタンド原価計算テンプレート初期部材'
WHERE NOT EXISTS (SELECT 1 FROM platform_parts WHERE part_code = 'PART-CARTON-SEAL');

INSERT INTO platform_parts (part_code, part_name, sort_order, status, remark)
SELECT 'PART-MASTER-PACK', 'マスター 袋 or 箱', 90, 'ACTIVE', 'アクリルスタンド原価計算テンプレート初期部材'
WHERE NOT EXISTS (SELECT 1 FROM platform_parts WHERE part_code = 'PART-MASTER-PACK');

INSERT INTO platform_parts (part_code, part_name, sort_order, status, remark)
SELECT 'PART-CARTON', 'カートン', 100, 'ACTIVE', 'アクリルスタンド原価計算テンプレート初期部材'
WHERE NOT EXISTS (SELECT 1 FROM platform_parts WHERE part_code = 'PART-CARTON');

INSERT INTO platform_parts (part_code, part_name, sort_order, status, remark)
SELECT 'PART-SUPPLIED-MATERIAL', 'その他 支給部材', 110, 'ACTIVE', 'アクリルスタンド原価計算テンプレート初期部材'
WHERE NOT EXISTS (SELECT 1 FROM platform_parts WHERE part_code = 'PART-SUPPLIED-MATERIAL');

INSERT INTO platform_parts (part_code, part_name, sort_order, status, remark)
SELECT 'PART-CUSTOMS-DUTY', '関税', 120, 'ACTIVE', 'アクリルスタンド原価計算テンプレート初期部材'
WHERE NOT EXISTS (SELECT 1 FROM platform_parts WHERE part_code = 'PART-CUSTOMS-DUTY');

INSERT INTO platform_parts (part_code, part_name, sort_order, status, remark)
SELECT 'PART-IMPORT-FREIGHT', '輸入運賃', 130, 'ACTIVE', 'アクリルスタンド原価計算テンプレート初期部材'
WHERE NOT EXISTS (SELECT 1 FROM platform_parts WHERE part_code = 'PART-IMPORT-FREIGHT');

INSERT INTO platform_materials (material_code, material_name, material_category, default_unit, sort_order, status, remark)
SELECT 'MAT-COPY-PAPER', 'コピー用紙', '紙', '枚', 30, 'ACTIVE', '取説用'
WHERE NOT EXISTS (SELECT 1 FROM platform_materials WHERE material_code = 'MAT-COPY-PAPER');

INSERT INTO platform_materials (material_code, material_name, material_category, default_unit, sort_order, status, remark)
SELECT 'MAT-CERTIFICATE', '有 or 無', '証紙', '枚', 40, 'ACTIVE', '証紙有無'
WHERE NOT EXISTS (SELECT 1 FROM platform_materials WHERE material_code = 'MAT-CERTIFICATE');

INSERT INTO platform_materials (material_code, material_name, material_category, default_unit, sort_order, status, remark)
SELECT 'MAT-MASTER-SEAL', 'マスターシール', 'ラベル', '枚', 50, 'ACTIVE', 'マスターシール'
WHERE NOT EXISTS (SELECT 1 FROM platform_materials WHERE material_code = 'MAT-MASTER-SEAL');

INSERT INTO platform_materials (material_code, material_name, material_category, default_unit, sort_order, status, remark)
SELECT 'MAT-CARTON-SEAL', 'カートンシール', 'ラベル', '枚', 60, 'ACTIVE', 'カートンシール'
WHERE NOT EXISTS (SELECT 1 FROM platform_materials WHERE material_code = 'MAT-CARTON-SEAL');

INSERT INTO platform_materials (material_code, material_name, material_category, default_unit, sort_order, status, remark)
SELECT 'MAT-MASTER-PACK', 'マスター 袋 or 箱', '包装', '個', 70, 'ACTIVE', 'マスター包装'
WHERE NOT EXISTS (SELECT 1 FROM platform_materials WHERE material_code = 'MAT-MASTER-PACK');

INSERT INTO platform_materials (material_code, material_name, material_category, default_unit, sort_order, status, remark)
SELECT 'MAT-CARTON', 'カートン', '包装', '箱', 80, 'ACTIVE', '外装カートン'
WHERE NOT EXISTS (SELECT 1 FROM platform_materials WHERE material_code = 'MAT-CARTON');

INSERT INTO platform_processes (process_code, process_name, process_category, default_unit, status, remark)
SELECT 'PROC-CUTTING', '断裁', '加工', 'pcs', 'ACTIVE', '台紙・取説加工'
WHERE NOT EXISTS (SELECT 1 FROM platform_processes WHERE process_code = 'PROC-CUTTING');

INSERT INTO platform_processes (process_code, process_name, process_category, default_unit, status, remark)
SELECT 'PROC-BACK-SLIT', '裏スリット', '加工', 'pcs', 'ACTIVE', '台紙加工'
WHERE NOT EXISTS (SELECT 1 FROM platform_processes WHERE process_code = 'PROC-BACK-SLIT');

INSERT INTO platform_processes (process_code, process_name, process_category, default_unit, status, remark)
SELECT 'PROC-CERTIFICATE-PASTE', '証紙貼り', '加工', 'pcs', 'ACTIVE', '証紙貼付'
WHERE NOT EXISTS (SELECT 1 FROM platform_processes WHERE process_code = 'PROC-CERTIFICATE-PASTE');

INSERT INTO quote_cost_grid_template_columns
  (template_sheet_id, column_key, column_ref, label, value_type, sort_order)
SELECT s.template_sheet_id, 'Q', 'Q', '加工', 'text', 17
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1
  AND s.sheet_role = 'cost_quantity'
  AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (
    SELECT 1 FROM quote_cost_grid_template_columns c
    WHERE c.template_sheet_id = s.template_sheet_id AND c.column_key = 'Q'
  );

UPDATE quote_cost_grid_template_columns
SET label = '加工', value_type = 'text', sort_order = 17
WHERE template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'cost_quantity' AND sheet_name = '数量テンプレート'
  )
  AND column_key = 'Q';

INSERT INTO quote_cost_grid_template_rows
  (template_sheet_id, row_key, row_no, label, sort_order)
SELECT s.template_sheet_id, 'certificate', 28, '証紙', 28
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_rows r WHERE r.template_sheet_id = s.template_sheet_id AND r.row_key = 'certificate');

INSERT INTO quote_cost_grid_template_rows
  (template_sheet_id, row_key, row_no, label, sort_order)
SELECT s.template_sheet_id, 'masterSeal', 33, 'マスターシール', 33
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_rows r WHERE r.template_sheet_id = s.template_sheet_id AND r.row_key = 'masterSeal');

INSERT INTO quote_cost_grid_template_rows
  (template_sheet_id, row_key, row_no, label, sort_order)
SELECT s.template_sheet_id, 'cartonSeal', 34, 'カートンシール', 34
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_rows r WHERE r.template_sheet_id = s.template_sheet_id AND r.row_key = 'cartonSeal');

INSERT INTO quote_cost_grid_template_rows
  (template_sheet_id, row_key, row_no, label, sort_order)
SELECT s.template_sheet_id, 'masterPack', 35, 'マスター 袋 or 箱', 35
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_rows r WHERE r.template_sheet_id = s.template_sheet_id AND r.row_key = 'masterPack');

INSERT INTO quote_cost_grid_template_rows
  (template_sheet_id, row_key, row_no, label, sort_order)
SELECT s.template_sheet_id, 'carton', 36, 'カートン', 36
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_rows r WHERE r.template_sheet_id = s.template_sheet_id AND r.row_key = 'carton');

INSERT INTO quote_cost_grid_template_rows
  (template_sheet_id, row_key, row_no, label, sort_order)
SELECT s.template_sheet_id, 'suppliedMaterial', 37, 'その他 支給部材', 37
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_rows r WHERE r.template_sheet_id = s.template_sheet_id AND r.row_key = 'suppliedMaterial');

INSERT INTO quote_cost_grid_template_rows
  (template_sheet_id, row_key, row_no, label, sort_order)
SELECT s.template_sheet_id, 'customsDuty', 39, '関税', 39
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_rows r WHERE r.template_sheet_id = s.template_sheet_id AND r.row_key = 'customsDuty');

INSERT INTO quote_cost_grid_template_rows
  (template_sheet_id, row_key, row_no, label, sort_order)
SELECT s.template_sheet_id, 'importFreight', 40, '輸入運賃', 40
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_rows r WHERE r.template_sheet_id = s.template_sheet_id AND r.row_key = 'importFreight');

UPDATE quote_cost_grid_template_rows
SET label = '国内運賃', row_no = 41, sort_order = 41
WHERE template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'cost_quantity' AND sheet_name = '数量テンプレート'
  )
  AND row_key = 'domesticFreight';

UPDATE quote_cost_grid_template_cells
SET column_key = 'D', cell_role = 'input', value_type = 'text', default_value = '透明アクリル3mm厚',
    formula_text = NULL, editable = TRUE, sensitive_flag = TRUE, sort_order = 14
WHERE template_sheet_id IN (
    SELECT template_sheet_id FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'cost_quantity' AND sheet_name = '数量テンプレート'
  )
  AND UPPER(cell_ref) = 'D13';

UPDATE quote_cost_grid_template_cells
SET column_key = 'G', cell_role = 'input', value_type = 'text', default_value = '200×120',
    formula_text = NULL, editable = TRUE, sensitive_flag = TRUE, sort_order = 15
WHERE template_sheet_id IN (
    SELECT template_sheet_id FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'cost_quantity' AND sheet_name = '数量テンプレート'
  )
  AND UPPER(cell_ref) = 'G13';

UPDATE quote_cost_grid_template_cells
SET column_key = 'J', cell_role = 'input', value_type = 'text', default_value = 'UVインクジェット4C＋白 / 0C',
    formula_text = NULL, editable = TRUE, sensitive_flag = TRUE, sort_order = 16
WHERE template_sheet_id IN (
    SELECT template_sheet_id FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'cost_quantity' AND sheet_name = '数量テンプレート'
  )
  AND UPPER(cell_ref) = 'J13';

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'body', 'Q', 'Q13', 'input', 'text', 'レーザーカット / トメ付き', NULL, TRUE, TRUE, 17
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'Q13');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'backingPaper', 'D', 'D16', 'input', 'text', 'カード210g/㎡', NULL, TRUE, TRUE, 160
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'D16');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'backingPaper', 'G', 'G16', 'input', 'text', '60×60', NULL, TRUE, TRUE, 161
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'G16');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'backingPaper', 'J', 'J16', 'input', 'text', 'スミ1C / 0C', NULL, TRUE, TRUE, 162
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'J16');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'backingPaper', 'Q', 'Q16', 'input', 'text', '断裁 / 裏スリット', NULL, TRUE, TRUE, 163
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'Q16');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'instruction', 'D', 'D17', 'input', 'text', 'コピー用紙', NULL, TRUE, TRUE, 170
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'D17');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'instruction', 'G', 'G17', 'input', 'text', '65×65', NULL, TRUE, TRUE, 171
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'G17');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'instruction', 'J', 'J17', 'input', 'text', 'スミ1C / 0C', NULL, TRUE, TRUE, 172
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'J17');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'instruction', 'Q', 'Q17', 'input', 'text', '断裁', NULL, TRUE, TRUE, 173
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'Q17');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'opp', 'D', 'D19', 'input', 'text', 'OPP #40 クリアヘッダー袋 CH-17', NULL, TRUE, TRUE, 190
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'D19');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'opp', 'G', 'G19', 'input', 'text', '250×125', NULL, TRUE, TRUE, 191
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'G19');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'certificate', 'B', 'B28', 'fixed', 'text', '証紙', NULL, FALSE, TRUE, 280
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'B28');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'certificate', 'D', 'D28', 'input', 'text', '有 or 無', NULL, TRUE, TRUE, 281
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'D28');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'certificate', 'J', 'J28', 'input', 'text', '個貼り or マスター単位貼り', NULL, TRUE, TRUE, 282
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'J28');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'certificate', 'Q', 'Q28', 'input', 'text', '証紙入荷予定日：月 日', NULL, TRUE, TRUE, 283
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'Q28');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'setFee', 'Q', 'Q30', 'input', 'text', 'セット場所', NULL, TRUE, TRUE, 300
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'Q30');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'inspection', 'D', 'D31', 'input', 'text', '全数検品 or 抜き打ち検品 or セットしながら検品', NULL, TRUE, TRUE, 310
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'D31');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'inspection', 'Q', 'Q31', 'input', 'text', '検品場所', NULL, TRUE, TRUE, 311
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'Q31');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'masterSeal', 'B', 'B33', 'fixed', 'text', 'マスターシール', NULL, FALSE, TRUE, 330
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'B33');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'cartonSeal', 'B', 'B34', 'fixed', 'text', 'カートンシール', NULL, FALSE, TRUE, 340
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'B34');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'masterPack', 'B', 'B35', 'fixed', 'text', 'マスター 袋 or 箱', NULL, FALSE, TRUE, 350
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'B35');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'carton', 'B', 'B36', 'fixed', 'text', 'カートン', NULL, FALSE, TRUE, 360
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'B36');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'suppliedMaterial', 'B', 'B37', 'fixed', 'text', 'その他 支給部材', NULL, FALSE, TRUE, 370
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'B37');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'customsDuty', 'B', 'B39', 'fixed', 'text', '関税', NULL, FALSE, TRUE, 390
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'B39');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'customsDuty', 'D', 'E39', 'input', 'percent', '', NULL, TRUE, TRUE, 391
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'E39');

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type, default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT s.template_sheet_id, 'importFreight', 'B', 'B40', 'fixed', 'text', '輸入運賃', NULL, FALSE, TRUE, 400
FROM quote_cost_grid_template_sheets s
WHERE s.template_version_id = 1 AND s.sheet_role = 'cost_quantity' AND s.sheet_name = '数量テンプレート'
  AND NOT EXISTS (SELECT 1 FROM quote_cost_grid_template_cells c WHERE c.template_sheet_id = s.template_sheet_id AND UPPER(c.cell_ref) = 'B40');

UPDATE quote_cost_grid_template_cells
SET default_value = '国内運賃', row_key = 'domesticFreight', column_key = 'B', cell_role = 'fixed',
    value_type = 'text', formula_text = NULL, editable = FALSE, sensitive_flag = TRUE, sort_order = 410
WHERE template_sheet_id IN (
    SELECT template_sheet_id FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'cost_quantity' AND sheet_name = '数量テンプレート'
  )
  AND UPPER(cell_ref) = 'B41';
