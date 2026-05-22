UPDATE platform_customers
SET customer_name = 'MOVIC',
    customer_short_name = 'MOVIC',
    status = 'ACTIVE',
    remark = 'V11 仕様テンプレート試点 / MOVIC アクリル標準デモ顧客'
WHERE customer_code = 'MOVIC';

INSERT INTO platform_customer_contacts
  (customer_id, contact_name, department, position_name, email, phone, remark, status, is_default_contact)
SELECT c.customer_id,
       'MOVIC 営業窓口',
       '商品企画部',
       '営業担当',
       'movic-demo@example.com',
       '03-0000-0000',
       'V11 アクリル_MOVIC 標準担当',
       'ACTIVE',
       TRUE
FROM platform_customers c
WHERE c.customer_code = 'MOVIC'
  AND NOT EXISTS (
    SELECT 1
    FROM platform_customer_contacts contact
    WHERE contact.customer_id = c.customer_id
      AND contact.contact_name = 'MOVIC 営業窓口'
  );

UPDATE platform_customer_contacts
SET is_default_contact = TRUE,
    department = '商品企画部',
    position_name = '営業担当',
    email = 'movic-demo@example.com',
    phone = '03-0000-0000',
    status = 'ACTIVE'
WHERE contact_name = 'MOVIC 営業窓口'
  AND customer_id IN (SELECT customer_id FROM platform_customers WHERE customer_code = 'MOVIC');

INSERT INTO platform_customer_addresses
  (customer_id, address_code, address_name, postal_code, address, is_default_delivery, status, remark)
SELECT c.customer_id,
       'MOVIC-D001',
       'MOVIC 標準納品先',
       '101-0021',
       '東京都千代田区外神田1-1-1 MOVIC 標準納品先',
       TRUE,
       'ACTIVE',
       'V11 アクリル_MOVIC 標準納品先'
FROM platform_customers c
WHERE c.customer_code = 'MOVIC'
  AND NOT EXISTS (
    SELECT 1
    FROM platform_customer_addresses address
    WHERE address.customer_id = c.customer_id
      AND address.address_code = 'MOVIC-D001'
  );

UPDATE platform_customer_addresses
SET address_name = 'MOVIC 標準納品先',
    postal_code = '101-0021',
    address = '東京都千代田区外神田1-1-1 MOVIC 標準納品先',
    is_default_delivery = TRUE,
    status = 'ACTIVE',
    remark = 'V11 アクリル_MOVIC 標準納品先'
WHERE address_code = 'MOVIC-D001'
  AND customer_id IN (SELECT customer_id FROM platform_customers WHERE customer_code = 'MOVIC');

UPDATE platform_customer_billing_settings
SET payment_terms = '月末締め翌月末払い',
    payment_type = '掛け',
    status = 'ACTIVE'
WHERE customer_id IN (SELECT customer_id FROM platform_customers WHERE customer_code = 'MOVIC');

UPDATE platform_products
SET product_category = 'アクリル',
    product_name = 'アクリルスタンド',
    size_text = '3mm厚 / 案件別サイズ指定',
    material = '透明アクリル3mm厚',
    print_method = 'UVインクジェット4C＋白',
    process_method = 'レーザーカット / トメ付き / 組立',
    default_production_route = 'OUTSOURCED_FACTORY',
    item_name1 = 'アクリルスタンド',
    item_name2 = '台座付き',
    default_packing_type = 'CARTON',
    qty_per_case = 100,
    status = 'ACTIVE'
WHERE product_code = 'ACRYLIC-STAND';

INSERT INTO quote_cost_grid_template_versions
  (template_name, product_type, version_no, status, visibility, parent_template_version_id, published_at)
SELECT 'ACRYLIC_MOVIC 原価計算テンプレート',
       'アクリルスタンド',
       'v11-movic',
       'PUBLISHED',
       'PUBLIC',
       source.template_version_id,
       CURRENT_TIMESTAMP
FROM quote_cost_grid_template_versions source
WHERE source.template_version_id = 1
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_versions existing
    WHERE existing.template_name = 'ACRYLIC_MOVIC 原価計算テンプレート'
      AND existing.version_no = 'v11-movic'
  );

INSERT INTO quote_cost_grid_template_sheets
  (template_version_id, sheet_name, sheet_role, sort_order)
SELECT target.template_version_id,
       source_sheet.sheet_name,
       source_sheet.sheet_role,
       source_sheet.sort_order
FROM quote_cost_grid_template_versions target
JOIN quote_cost_grid_template_sheets source_sheet ON source_sheet.template_version_id = 1
WHERE target.template_name = 'ACRYLIC_MOVIC 原価計算テンプレート'
  AND target.version_no = 'v11-movic'
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_sheets existing
    WHERE existing.template_version_id = target.template_version_id
      AND existing.sheet_name = source_sheet.sheet_name
  );

INSERT INTO quote_cost_grid_template_rows
  (template_sheet_id, row_key, row_no, label, sort_order,
   part_material_option_id, default_size_option_id, default_print_spec_id,
   default_processor_name, order_qty_formula, default_unit_price)
SELECT target_sheet.template_sheet_id,
       source_row.row_key,
       source_row.row_no,
       source_row.label,
       source_row.sort_order,
       source_row.part_material_option_id,
       source_row.default_size_option_id,
       source_row.default_print_spec_id,
       source_row.default_processor_name,
       source_row.order_qty_formula,
       source_row.default_unit_price
FROM quote_cost_grid_template_versions target
JOIN quote_cost_grid_template_sheets source_sheet ON source_sheet.template_version_id = 1
JOIN quote_cost_grid_template_sheets target_sheet
  ON target_sheet.template_version_id = target.template_version_id
 AND target_sheet.sheet_name = source_sheet.sheet_name
JOIN quote_cost_grid_template_rows source_row ON source_row.template_sheet_id = source_sheet.template_sheet_id
WHERE target.template_name = 'ACRYLIC_MOVIC 原価計算テンプレート'
  AND target.version_no = 'v11-movic'
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_rows existing
    WHERE existing.template_sheet_id = target_sheet.template_sheet_id
      AND existing.row_key = source_row.row_key
  );

INSERT INTO quote_cost_grid_template_columns
  (template_sheet_id, column_key, column_ref, label, value_type, source_type, source_field, sort_order)
SELECT target_sheet.template_sheet_id,
       source_column.column_key,
       source_column.column_ref,
       source_column.label,
       source_column.value_type,
       source_column.source_type,
       source_column.source_field,
       source_column.sort_order
FROM quote_cost_grid_template_versions target
JOIN quote_cost_grid_template_sheets source_sheet ON source_sheet.template_version_id = 1
JOIN quote_cost_grid_template_sheets target_sheet
  ON target_sheet.template_version_id = target.template_version_id
 AND target_sheet.sheet_name = source_sheet.sheet_name
JOIN quote_cost_grid_template_columns source_column ON source_column.template_sheet_id = source_sheet.template_sheet_id
WHERE target.template_name = 'ACRYLIC_MOVIC 原価計算テンプレート'
  AND target.version_no = 'v11-movic'
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_columns existing
    WHERE existing.template_sheet_id = target_sheet.template_sheet_id
      AND existing.column_key = source_column.column_key
  );

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type,
   default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT target_sheet.template_sheet_id,
       source_cell.row_key,
       source_cell.column_key,
       source_cell.cell_ref,
       source_cell.cell_role,
       source_cell.value_type,
       source_cell.default_value,
       source_cell.formula_text,
       source_cell.editable,
       source_cell.sensitive_flag,
       source_cell.sort_order
FROM quote_cost_grid_template_versions target
JOIN quote_cost_grid_template_sheets source_sheet ON source_sheet.template_version_id = 1
JOIN quote_cost_grid_template_sheets target_sheet
  ON target_sheet.template_version_id = target.template_version_id
 AND target_sheet.sheet_name = source_sheet.sheet_name
JOIN quote_cost_grid_template_cells source_cell ON source_cell.template_sheet_id = source_sheet.template_sheet_id
WHERE target.template_name = 'ACRYLIC_MOVIC 原価計算テンプレート'
  AND target.version_no = 'v11-movic'
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_cells existing
    WHERE existing.template_sheet_id = target_sheet.template_sheet_id
      AND existing.cell_ref = source_cell.cell_ref
  );

INSERT INTO quote_cost_grid_template_output_mappings
  (template_version_id, target_scope, target_field, source_sheet_name, source_cell_ref,
   value_type, sensitive_flag, sort_order)
SELECT target.template_version_id,
       mapping.target_scope,
       mapping.target_field,
       mapping.source_sheet_name,
       mapping.source_cell_ref,
       mapping.value_type,
       mapping.sensitive_flag,
       mapping.sort_order
FROM quote_cost_grid_template_versions target
JOIN quote_cost_grid_template_output_mappings mapping ON mapping.template_version_id = 1
WHERE target.template_name = 'ACRYLIC_MOVIC 原価計算テンプレート'
  AND target.version_no = 'v11-movic'
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_output_mappings existing
    WHERE existing.template_version_id = target.template_version_id
      AND existing.target_scope = mapping.target_scope
      AND existing.target_field = mapping.target_field
  );

UPDATE platform_spec_templates
SET template_name = 'アクリル_MOVIC',
    cost_grid_template_version_id = (
      SELECT template_version_id
      FROM quote_cost_grid_template_versions
      WHERE template_name = 'ACRYLIC_MOVIC 原価計算テンプレート'
        AND version_no = 'v11-movic'
      LIMIT 1
    ),
    size_spec = '3mm厚 / 案件別サイズ指定',
    material = '透明アクリル3mm厚',
    print_method = 'UVインクジェット4C＋白',
    packing_method = 'OPP袋入れ / 台紙同梱 / 100個単位外箱',
    supplied_materials = '支給資材は原価計算の支給資材チェック済み明細を正式参照',
    manufacturing_notes = 'MOVIC向けアクリル商品の標準仕様。色校正結果、下版データ、柄名を優先確認。',
    final_spec_note = 'アクリル_MOVIC 標準仕様テンプレートから反映。案件固有の柄名・数量・納期は営業が追記。',
    label_title = 'MOVIC アクリルスタンド',
    production_note = '台座向き、OPP封入、JAN/価格ラベル有無を下版時に確認。',
    delivery_note = '客サンプル / 版元サンプル / 量産用途を分けて納品書を作成。',
    delivery_address_text = 'MOVIC 標準納品先（案件ごとの納品先指定がある場合は優先）',
    delivery_note_type = 'TEMPORARY',
    custom_carton_label_required = TRUE,
    packing_instruction = '数量別に入数、外箱ラベル、同梱物を確認。混在梱包時は柄別明細を添付。',
    type_detail_text = 'アクリルスタンド / MOVIC 標準：本体、台座、OPP、台紙、ラベル、納品書設定',
    status = 'ACTIVE',
    sort_order = 10
WHERE template_code = 'ACRYLIC_MOVIC';
