UPDATE platform_materials
SET material_name = '証紙選択',
    material_category = '証紙',
    remark = '証紙の有無を選ぶための親材料'
WHERE material_code = 'MAT-CERTIFICATE';

UPDATE platform_materials
SET material_name = 'マスター包装種別',
    material_category = '包装',
    remark = 'マスター包装の袋/箱を選ぶための親材料'
WHERE material_code = 'MAT-MASTER-PACK';

UPDATE platform_parts
SET part_name = 'マスター包装',
    remark = 'マスター包装の袋/箱は材料選択で管理'
WHERE part_code = 'PART-MASTER-PACK';

INSERT INTO platform_materials
  (material_code, material_name, material_category, parent_material_id, default_unit, sort_order, status, remark)
SELECT 'MAT-CERTIFICATE-YES', '有', '証紙', parent.material_id, '枚', 401, 'ACTIVE', '証紙あり'
FROM platform_materials parent
WHERE parent.material_code = 'MAT-CERTIFICATE'
  AND NOT EXISTS (SELECT 1 FROM platform_materials WHERE material_code = 'MAT-CERTIFICATE-YES');

INSERT INTO platform_materials
  (material_code, material_name, material_category, parent_material_id, default_unit, sort_order, status, remark)
SELECT 'MAT-CERTIFICATE-NO', '無', '証紙', parent.material_id, '枚', 402, 'ACTIVE', '証紙なし'
FROM platform_materials parent
WHERE parent.material_code = 'MAT-CERTIFICATE'
  AND NOT EXISTS (SELECT 1 FROM platform_materials WHERE material_code = 'MAT-CERTIFICATE-NO');

INSERT INTO platform_materials
  (material_code, material_name, material_category, default_unit, sort_order, status, remark)
SELECT 'MAT-INSPECTION-FULL', '全数検品', '検品方法', 'pcs', 601, 'ACTIVE', '検品方法選択肢'
WHERE NOT EXISTS (SELECT 1 FROM platform_materials WHERE material_code = 'MAT-INSPECTION-FULL');

INSERT INTO platform_materials
  (material_code, material_name, material_category, default_unit, sort_order, status, remark)
SELECT 'MAT-INSPECTION-SAMPLING', '抜き打ち検品', '検品方法', 'pcs', 602, 'ACTIVE', '検品方法選択肢'
WHERE NOT EXISTS (SELECT 1 FROM platform_materials WHERE material_code = 'MAT-INSPECTION-SAMPLING');

INSERT INTO platform_materials
  (material_code, material_name, material_category, default_unit, sort_order, status, remark)
SELECT 'MAT-INSPECTION-WITH-SET', 'セットしながら検品', '検品方法', 'pcs', 603, 'ACTIVE', '検品方法選択肢'
WHERE NOT EXISTS (SELECT 1 FROM platform_materials WHERE material_code = 'MAT-INSPECTION-WITH-SET');

INSERT INTO platform_materials
  (material_code, material_name, material_category, parent_material_id, default_unit, sort_order, status, remark)
SELECT 'MAT-MASTER-PACK-BAG', '袋', '包装', parent.material_id, '個', 701, 'ACTIVE', 'マスター包装選択肢'
FROM platform_materials parent
WHERE parent.material_code = 'MAT-MASTER-PACK'
  AND NOT EXISTS (SELECT 1 FROM platform_materials WHERE material_code = 'MAT-MASTER-PACK-BAG');

INSERT INTO platform_materials
  (material_code, material_name, material_category, parent_material_id, default_unit, sort_order, status, remark)
SELECT 'MAT-MASTER-PACK-BOX', '箱', '包装', parent.material_id, '個', 702, 'ACTIVE', 'マスター包装選択肢'
FROM platform_materials parent
WHERE parent.material_code = 'MAT-MASTER-PACK'
  AND NOT EXISTS (SELECT 1 FROM platform_materials WHERE material_code = 'MAT-MASTER-PACK-BOX');

INSERT INTO platform_print_specs
  (print_spec_code, print_spec_text, front_color, back_color, status, remark)
SELECT 'PRINT-CERTIFICATE-INDIVIDUAL', '個貼り', '個貼り', NULL, 'ACTIVE', '証紙貼付単位'
WHERE NOT EXISTS (SELECT 1 FROM platform_print_specs WHERE print_spec_code = 'PRINT-CERTIFICATE-INDIVIDUAL');

INSERT INTO platform_print_specs
  (print_spec_code, print_spec_text, front_color, back_color, status, remark)
SELECT 'PRINT-CERTIFICATE-MASTER', 'マスター単位貼り', 'マスター単位貼り', NULL, 'ACTIVE', '証紙貼付単位'
WHERE NOT EXISTS (SELECT 1 FROM platform_print_specs WHERE print_spec_code = 'PRINT-CERTIFICATE-MASTER');

INSERT INTO platform_part_material_options
  (option_code, part_id, material_id, default_size_option_id, default_print_spec_id,
   default_processor_name, default_unit, requires_size, requires_print, requires_process,
   default_order_qty_formula, default_unit_price, status, remark)
SELECT 'PMO-CERTIFICATE-YES', p.part_id, m.material_id, NULL, pr.print_spec_id,
       NULL, '枚', FALSE, TRUE, FALSE, NULL, NULL, 'ACTIVE', '証紙あり'
FROM platform_parts p
JOIN platform_materials m ON m.material_code = 'MAT-CERTIFICATE-YES'
JOIN platform_print_specs pr ON pr.print_spec_code = 'PRINT-CERTIFICATE-INDIVIDUAL'
WHERE p.part_code = 'PART-CERTIFICATE'
  AND NOT EXISTS (SELECT 1 FROM platform_part_material_options WHERE option_code = 'PMO-CERTIFICATE-YES');

INSERT INTO platform_part_material_options
  (option_code, part_id, material_id, default_size_option_id, default_print_spec_id,
   default_processor_name, default_unit, requires_size, requires_print, requires_process,
   default_order_qty_formula, default_unit_price, status, remark)
SELECT 'PMO-CERTIFICATE-NO', p.part_id, m.material_id, NULL, NULL,
       NULL, '枚', FALSE, FALSE, FALSE, NULL, NULL, 'ACTIVE', '証紙なし'
FROM platform_parts p
JOIN platform_materials m ON m.material_code = 'MAT-CERTIFICATE-NO'
WHERE p.part_code = 'PART-CERTIFICATE'
  AND NOT EXISTS (SELECT 1 FROM platform_part_material_options WHERE option_code = 'PMO-CERTIFICATE-NO');

INSERT INTO platform_part_material_options
  (option_code, part_id, material_id, default_size_option_id, default_print_spec_id,
   default_processor_name, default_unit, requires_size, requires_print, requires_process,
   default_order_qty_formula, default_unit_price, status, remark)
SELECT 'PMO-INSPECTION-FULL', p.part_id, m.material_id, NULL, NULL,
       NULL, 'pcs', FALSE, FALSE, FALSE, NULL, NULL, 'ACTIVE', '全数検品'
FROM platform_parts p
JOIN platform_materials m ON m.material_code = 'MAT-INSPECTION-FULL'
WHERE p.part_code = 'PART-INSPECTION'
  AND NOT EXISTS (SELECT 1 FROM platform_part_material_options WHERE option_code = 'PMO-INSPECTION-FULL');

INSERT INTO platform_part_material_options
  (option_code, part_id, material_id, default_size_option_id, default_print_spec_id,
   default_processor_name, default_unit, requires_size, requires_print, requires_process,
   default_order_qty_formula, default_unit_price, status, remark)
SELECT 'PMO-INSPECTION-SAMPLING', p.part_id, m.material_id, NULL, NULL,
       NULL, 'pcs', FALSE, FALSE, FALSE, NULL, NULL, 'ACTIVE', '抜き打ち検品'
FROM platform_parts p
JOIN platform_materials m ON m.material_code = 'MAT-INSPECTION-SAMPLING'
WHERE p.part_code = 'PART-INSPECTION'
  AND NOT EXISTS (SELECT 1 FROM platform_part_material_options WHERE option_code = 'PMO-INSPECTION-SAMPLING');

INSERT INTO platform_part_material_options
  (option_code, part_id, material_id, default_size_option_id, default_print_spec_id,
   default_processor_name, default_unit, requires_size, requires_print, requires_process,
   default_order_qty_formula, default_unit_price, status, remark)
SELECT 'PMO-INSPECTION-WITH-SET', p.part_id, m.material_id, NULL, NULL,
       NULL, 'pcs', FALSE, FALSE, FALSE, NULL, NULL, 'ACTIVE', 'セットしながら検品'
FROM platform_parts p
JOIN platform_materials m ON m.material_code = 'MAT-INSPECTION-WITH-SET'
WHERE p.part_code = 'PART-INSPECTION'
  AND NOT EXISTS (SELECT 1 FROM platform_part_material_options WHERE option_code = 'PMO-INSPECTION-WITH-SET');

INSERT INTO platform_part_material_options
  (option_code, part_id, material_id, default_size_option_id, default_print_spec_id,
   default_processor_name, default_unit, requires_size, requires_print, requires_process,
   default_order_qty_formula, default_unit_price, status, remark)
SELECT 'PMO-MASTER-PACK-BAG', p.part_id, m.material_id, NULL, NULL,
       NULL, '個', FALSE, FALSE, FALSE, NULL, NULL, 'ACTIVE', 'マスター包装 袋'
FROM platform_parts p
JOIN platform_materials m ON m.material_code = 'MAT-MASTER-PACK-BAG'
WHERE p.part_code = 'PART-MASTER-PACK'
  AND NOT EXISTS (SELECT 1 FROM platform_part_material_options WHERE option_code = 'PMO-MASTER-PACK-BAG');

INSERT INTO platform_part_material_options
  (option_code, part_id, material_id, default_size_option_id, default_print_spec_id,
   default_processor_name, default_unit, requires_size, requires_print, requires_process,
   default_order_qty_formula, default_unit_price, status, remark)
SELECT 'PMO-MASTER-PACK-BOX', p.part_id, m.material_id, NULL, NULL,
       NULL, '個', FALSE, FALSE, FALSE, NULL, NULL, 'ACTIVE', 'マスター包装 箱'
FROM platform_parts p
JOIN platform_materials m ON m.material_code = 'MAT-MASTER-PACK-BOX'
WHERE p.part_code = 'PART-MASTER-PACK'
  AND NOT EXISTS (SELECT 1 FROM platform_part_material_options WHERE option_code = 'PMO-MASTER-PACK-BOX');

INSERT INTO platform_part_material_print_options (option_id, print_spec_id, is_default, sort_order)
SELECT o.option_id, pr.print_spec_id, pr.print_spec_code = 'PRINT-CERTIFICATE-INDIVIDUAL', x.sort_order
FROM platform_part_material_options o
JOIN (
  SELECT 'PRINT-CERTIFICATE-INDIVIDUAL' print_spec_code, 10 sort_order
  UNION ALL SELECT 'PRINT-CERTIFICATE-MASTER', 20
) x
JOIN platform_print_specs pr ON pr.print_spec_code = x.print_spec_code
WHERE o.option_code = 'PMO-CERTIFICATE-YES'
  AND NOT EXISTS (
    SELECT 1 FROM platform_part_material_print_options existing
    WHERE existing.option_id = o.option_id AND existing.print_spec_id = pr.print_spec_id
  );

UPDATE quote_cost_grid_template_rows r
SET part_material_option_id = (SELECT option_id FROM platform_part_material_options WHERE option_code = 'PMO-CERTIFICATE-YES'),
    default_size_option_id = NULL,
    default_print_spec_id = (SELECT print_spec_id FROM platform_print_specs WHERE print_spec_code = 'PRINT-CERTIFICATE-INDIVIDUAL'),
    default_processor_name = NULL,
    order_qty_formula = NULL,
    default_unit_price = NULL
WHERE r.row_key = 'certificate'
  AND EXISTS (
    SELECT 1 FROM quote_cost_grid_template_sheets s
    WHERE s.template_sheet_id = r.template_sheet_id
      AND s.template_version_id = 1
      AND s.sheet_role = 'cost_quantity'
  );

UPDATE quote_cost_grid_template_rows r
SET part_material_option_id = (SELECT option_id FROM platform_part_material_options WHERE option_code = 'PMO-INSPECTION-FULL'),
    default_size_option_id = NULL,
    default_print_spec_id = NULL,
    default_processor_name = NULL,
    order_qty_formula = NULL,
    default_unit_price = NULL
WHERE r.row_key = 'inspection'
  AND EXISTS (
    SELECT 1 FROM quote_cost_grid_template_sheets s
    WHERE s.template_sheet_id = r.template_sheet_id
      AND s.template_version_id = 1
      AND s.sheet_role = 'cost_quantity'
  );

UPDATE quote_cost_grid_template_rows r
SET label = 'マスター包装',
    part_material_option_id = (SELECT option_id FROM platform_part_material_options WHERE option_code = 'PMO-MASTER-PACK-BAG'),
    default_size_option_id = NULL,
    default_print_spec_id = NULL,
    default_processor_name = NULL,
    order_qty_formula = NULL,
    default_unit_price = NULL
WHERE r.row_key = 'masterPack'
  AND EXISTS (
    SELECT 1 FROM quote_cost_grid_template_sheets s
    WHERE s.template_sheet_id = r.template_sheet_id
      AND s.template_version_id = 1
      AND s.sheet_role = 'cost_quantity'
  );

UPDATE quote_cost_grid_template_cells c
SET default_value = CASE c.column_key
      WHEN 'D' THEN '有'
      WHEN 'J' THEN '個貼り'
      ELSE default_value
    END
WHERE c.row_key = 'certificate'
  AND c.column_key IN ('D', 'J')
  AND EXISTS (
    SELECT 1 FROM quote_cost_grid_template_sheets s
    WHERE s.template_sheet_id = c.template_sheet_id
      AND s.template_version_id = 1
      AND s.sheet_role = 'cost_quantity'
  );

UPDATE quote_cost_grid_template_cells c
SET default_value = '全数検品'
WHERE c.row_key = 'inspection'
  AND c.column_key = 'D'
  AND EXISTS (
    SELECT 1 FROM quote_cost_grid_template_sheets s
    WHERE s.template_sheet_id = c.template_sheet_id
      AND s.template_version_id = 1
      AND s.sheet_role = 'cost_quantity'
  );

UPDATE quote_cost_grid_template_cells c
SET default_value = CASE c.column_key
      WHEN 'B' THEN 'マスター包装'
      WHEN 'D' THEN '袋'
      ELSE default_value
    END
WHERE c.row_key = 'masterPack'
  AND c.column_key IN ('B', 'D')
  AND EXISTS (
    SELECT 1 FROM quote_cost_grid_template_sheets s
    WHERE s.template_sheet_id = c.template_sheet_id
      AND s.template_version_id = 1
      AND s.sheet_role = 'cost_quantity'
  );
