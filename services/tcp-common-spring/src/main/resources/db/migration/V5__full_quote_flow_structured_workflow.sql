ALTER TABLE platform_customers ADD COLUMN contact_name VARCHAR(120) NULL;
ALTER TABLE platform_customers ADD COLUMN email VARCHAR(200) NULL;
ALTER TABLE platform_customers ADD COLUMN phone VARCHAR(80) NULL;
ALTER TABLE platform_customers ADD COLUMN address VARCHAR(500) NULL;
ALTER TABLE platform_customers ADD COLUMN payment_terms VARCHAR(200) NULL;
ALTER TABLE platform_customers ADD COLUMN sales_owner VARCHAR(120) NULL;
ALTER TABLE platform_customers ADD COLUMN status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE';
ALTER TABLE platform_customers ADD COLUMN remark VARCHAR(1000) NULL;

CREATE TABLE IF NOT EXISTS platform_products (
  product_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  product_code VARCHAR(64) NOT NULL UNIQUE,
  product_category VARCHAR(120) NOT NULL,
  product_name VARCHAR(200) NOT NULL,
  size_text VARCHAR(120) NULL,
  material VARCHAR(200) NULL,
  print_method VARCHAR(120) NULL,
  process_method VARCHAR(200) NULL,
  default_production_route VARCHAR(120) NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS platform_factories (
  factory_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  factory_code VARCHAR(64) NOT NULL UNIQUE,
  factory_name VARCHAR(200) NOT NULL,
  factory_type VARCHAR(80) NOT NULL,
  contact_name VARCHAR(120) NULL,
  phone VARCHAR(80) NULL,
  email VARCHAR(200) NULL,
  address VARCHAR(500) NULL,
  notification_method VARCHAR(120) NULL,
  fax_required BOOLEAN NOT NULL DEFAULT FALSE,
  system_notification_supported BOOLEAN NOT NULL DEFAULT TRUE,
  overseas_import_cost_required BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS platform_files (
  file_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  bucket_name VARCHAR(120) NOT NULL,
  object_key VARCHAR(500) NOT NULL,
  original_file_name VARCHAR(300) NOT NULL,
  content_type VARCHAR(200) NULL,
  file_size BIGINT NULL,
  business_domain VARCHAR(80) NULL,
  business_type VARCHAR(120) NULL,
  business_id VARCHAR(120) NULL,
  uploaded_by BIGINT NULL,
  uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_platform_files_object_key (object_key)
);

CREATE TABLE IF NOT EXISTS platform_audit_logs (
  audit_log_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  actor_user_id BIGINT NULL,
  actor_name VARCHAR(120) NULL,
  action_type VARCHAR(120) NOT NULL,
  business_domain VARCHAR(80) NOT NULL,
  business_id VARCHAR(120) NULL,
  detail VARCHAR(1000) NULL,
  operated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS core_business_activities (
  activity_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NULL,
  actor_name VARCHAR(120) NOT NULL,
  action_text VARCHAR(500) NOT NULL,
  activity_type VARCHAR(80) NULL,
  color VARCHAR(40) NULL,
  occurred_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS core_todos (
  todo_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NULL,
  todo_no VARCHAR(80) NOT NULL,
  title VARCHAR(300) NOT NULL,
  owner_role VARCHAR(80) NULL,
  due_at TIMESTAMP NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'OPEN',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS quote_versions (
  quote_version_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  version_no VARCHAR(40) NOT NULL,
  status VARCHAR(80) NOT NULL,
  changed_by VARCHAR(120) NULL,
  change_summary VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS quote_quantity_tiers (
  quantity_tier_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  quote_version_id BIGINT NOT NULL,
  case_id BIGINT NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(12, 2) NOT NULL,
  amount DECIMAL(14, 2) NOT NULL,
  previous_diff_rate VARCHAR(40) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS quote_cost_items (
  cost_item_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  quote_version_id BIGINT NOT NULL,
  case_id BIGINT NOT NULL,
  item_category VARCHAR(120) NOT NULL,
  vendor_name VARCHAR(200) NULL,
  amount DECIMAL(14, 2) NOT NULL,
  note VARCHAR(500) NULL,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS quote_customer_feedback (
  feedback_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  quote_document_id BIGINT NULL,
  decision VARCHAR(80) NOT NULL,
  comment VARCHAR(1000) NULL,
  registered_by BIGINT NULL,
  registered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS quote_final_estimates (
  final_estimate_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  final_quantity INT NOT NULL,
  unit_price DECIMAL(12, 2) NOT NULL,
  subtotal_amount DECIMAL(14, 2) NOT NULL,
  tax_amount DECIMAL(14, 2) NOT NULL,
  total_amount DECIMAL(14, 2) NOT NULL,
  production_route VARCHAR(120) NULL,
  shipping_scheduled_date DATE NULL,
  status VARCHAR(80) NOT NULL,
  remark VARCHAR(1000) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS quote_final_feedback (
  final_feedback_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  final_estimate_id BIGINT NOT NULL,
  case_id BIGINT NOT NULL,
  decision VARCHAR(80) NOT NULL,
  comment VARCHAR(1000) NULL,
  registered_by BIGINT NULL,
  registered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS production_proof_handoffs (
  proof_handoff_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  proof_request_id BIGINT NOT NULL,
  case_id BIGINT NOT NULL,
  prepress_status VARCHAR(80) NOT NULL,
  factory_share_status VARCHAR(80) NOT NULL,
  shared_at TIMESTAMP NULL,
  shared_by BIGINT NULL,
  assignee_name VARCHAR(120) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS production_proof_handoff_files (
  proof_handoff_file_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  proof_handoff_id BIGINT NOT NULL,
  file_role VARCHAR(120) NOT NULL,
  file_id BIGINT NULL,
  file_name VARCHAR(300) NOT NULL,
  owner_name VARCHAR(120) NULL,
  status VARCHAR(80) NOT NULL
);

CREATE TABLE IF NOT EXISTS production_proof_receivings (
  proof_receiving_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  proof_request_id BIGINT NOT NULL,
  case_id BIGINT NOT NULL,
  received_date DATE NULL,
  receiver_name VARCHAR(120) NULL,
  received_quantity INT NULL,
  appearance_result VARCHAR(120) NULL,
  tracking_no VARCHAR(120) NULL,
  delivery_company VARCHAR(120) NULL,
  shipped_date DATE NULL,
  arrived_date DATE NULL,
  status VARCHAR(80) NOT NULL,
  remark VARCHAR(1000) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS production_proof_sorting_destinations (
  sorting_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  proof_receiving_id BIGINT NOT NULL,
  destination_name VARCHAR(120) NOT NULL,
  quantity INT NOT NULL,
  delivery_method VARCHAR(120) NULL,
  status VARCHAR(80) NOT NULL
);

CREATE TABLE IF NOT EXISTS production_sample_feedback (
  sample_feedback_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  proof_receiving_id BIGINT NOT NULL,
  proof_request_id BIGINT NOT NULL,
  case_id BIGINT NOT NULL,
  decision VARCHAR(80) NOT NULL,
  reasons VARCHAR(500) NULL,
  comment VARCHAR(1000) NULL,
  registered_by BIGINT NULL,
  registered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS production_plate_releases (
  plate_release_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  proof_request_id BIGINT NULL,
  approval_content VARCHAR(1000) NULL,
  final_spec VARCHAR(1000) NULL,
  mass_quantity INT NULL,
  delivery_schedule VARCHAR(500) NULL,
  production_route VARCHAR(120) NULL,
  factory_id BIGINT NULL,
  status VARCHAR(80) NOT NULL,
  released_by BIGINT NULL,
  released_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS production_instructions (
  production_instruction_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  plate_release_id BIGINT NULL,
  factory_id BIGINT NULL,
  notification_method VARCHAR(120) NULL,
  status VARCHAR(80) NOT NULL,
  created_by BIGINT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  sent_at TIMESTAMP NULL,
  fax_marked_at TIMESTAMP NULL
);

CREATE TABLE IF NOT EXISTS production_instruction_assets (
  production_instruction_asset_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  production_instruction_id BIGINT NOT NULL,
  asset_name VARCHAR(120) NOT NULL,
  version_no VARCHAR(40) NULL,
  owner_name VARCHAR(120) NULL,
  status VARCHAR(80) NOT NULL,
  file_id BIGINT NULL
);

CREATE TABLE IF NOT EXISTS delivery_purchase_receivings (
  purchase_receiving_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  factory_id BIGINT NULL,
  shipped_date DATE NULL,
  received_date DATE NULL,
  received_quantity INT NULL,
  inspection_result VARCHAR(120) NULL,
  purchase_order_checked BOOLEAN NOT NULL DEFAULT FALSE,
  final_checked BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(80) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS delivery_purchase_imports (
  purchase_import_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  purchase_receiving_id BIGINT NULL,
  voucher_no VARCHAR(120) NULL,
  import_status VARCHAR(80) NOT NULL,
  imported_by BIGINT NULL,
  imported_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS delivery_customer_orders (
  customer_order_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  final_estimate_id BIGINT NULL,
  order_no VARCHAR(120) NULL,
  received_status VARCHAR(80) NOT NULL,
  received_date DATE NULL,
  received_by BIGINT NULL,
  customer_contact_name VARCHAR(120) NULL,
  amount_checked BOOLEAN NOT NULL DEFAULT FALSE,
  quantity_checked BOOLEAN NOT NULL DEFAULT FALSE,
  file_id BIGINT NULL,
  remark VARCHAR(1000) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS delivery_sales_imports (
  sales_import_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  customer_order_id BIGINT NULL,
  sales_voucher_no VARCHAR(120) NULL,
  import_status VARCHAR(80) NOT NULL,
  aladdin_posting_status VARCHAR(80) NULL,
  imported_by BIGINT NULL,
  imported_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS delivery_completion_checks (
  completion_check_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  case_id BIGINT NOT NULL,
  check_name VARCHAR(120) NOT NULL,
  detail VARCHAR(300) NULL,
  status VARCHAR(80) NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO platform_customers
  (customer_no, customer_name, contact_name, email, phone, payment_terms, sales_owner, status)
SELECT 'C001', '株式会社山田商事', '山田 一郎', 'ichiro@yamada.jp', '03-1234-5678', '月末締め翌月末', '山田 太郎', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM platform_customers WHERE customer_no = 'C001');

INSERT INTO platform_customers
  (customer_no, customer_name, contact_name, email, phone, payment_terms, sales_owner, status)
SELECT 'C002', '株式会社鈴木製作所', '鈴木 恵', 'megumi@suzuki.jp', '045-222-1111', '都度請求', '佐藤 花子', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM platform_customers WHERE customer_no = 'C002');

INSERT INTO platform_products
  (product_code, product_category, product_name, size_text, material, print_method, process_method, default_production_route)
SELECT 'P001', '印刷物', 'A4チラシ', 'A4', 'コート紙', 'オフセット', '断裁', '自社工場'
WHERE NOT EXISTS (SELECT 1 FROM platform_products WHERE product_code = 'P001');

INSERT INTO platform_products
  (product_code, product_category, product_name, size_text, material, print_method, process_method, default_production_route)
SELECT 'P002', '冊子', '中綴じ冊子', 'B5', '上質紙', 'オンデマンド', '中綴じ', '外包工場'
WHERE NOT EXISTS (SELECT 1 FROM platform_products WHERE product_code = 'P002');

INSERT INTO platform_factories
  (factory_code, factory_name, factory_type, contact_name, phone, email, notification_method, fax_required, system_notification_supported, status)
SELECT 'F001', '東京第一工場', '自社', '工藤 誠', '03-5555-1000', 'factory@tcp.jp', 'システム通知', FALSE, TRUE, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM platform_factories WHERE factory_code = 'F001');

INSERT INTO platform_factories
  (factory_code, factory_name, factory_type, contact_name, phone, email, notification_method, fax_required, system_notification_supported, status)
SELECT 'F002', '横浜印刷', '外包', '横浜 太一', '045-555-2000', 'print@yokohama.jp', 'FAX', TRUE, FALSE, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM platform_factories WHERE factory_code = 'F002');

INSERT INTO core_cases
  (case_id, case_no, customer_id, customer_name, sales_user_id, status, product_name, product_category, expected_quantity, expected_delivery_date)
SELECT 568, 'QF-2025-00568', 1, '株式会社山田商事', 1, 'FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK', 'A4チラシ', '印刷物', 10800, DATE '2025-06-18'
WHERE NOT EXISTS (SELECT 1 FROM core_cases WHERE case_no = 'QF-2025-00568');

INSERT INTO quote_instructions
  (quote_instruction_id, case_id, requested_by, product_name, expected_quantity, remark)
SELECT 568, 568, 1, 'A4チラシ', 10800, '0426 demo 概算指示'
WHERE NOT EXISTS (SELECT 1 FROM quote_instructions WHERE quote_instruction_id = 568);

INSERT INTO quote_versions (quote_version_id, case_id, version_no, status, changed_by, change_summary)
SELECT 5681, 568, 'V1.0', '履歴', '山田 太郎', '初回概算作成'
WHERE NOT EXISTS (SELECT 1 FROM quote_versions WHERE quote_version_id = 5681);

INSERT INTO quote_versions (quote_version_id, case_id, version_no, status, changed_by, change_summary)
SELECT 5682, 568, 'V1.1', '現行', '山田 太郎', '数量 16,200 部を追加'
WHERE NOT EXISTS (SELECT 1 FROM quote_versions WHERE quote_version_id = 5682);

INSERT INTO quote_quantity_tiers (quote_version_id, case_id, quantity, unit_price, amount, previous_diff_rate)
SELECT 5682, 568, 5400, 13.60, 73440, '-3.2%'
WHERE NOT EXISTS (SELECT 1 FROM quote_quantity_tiers WHERE quote_version_id = 5682 AND quantity = 5400);

INSERT INTO quote_quantity_tiers (quote_version_id, case_id, quantity, unit_price, amount, previous_diff_rate)
SELECT 5682, 568, 10800, 11.80, 127440, '-4.1%'
WHERE NOT EXISTS (SELECT 1 FROM quote_quantity_tiers WHERE quote_version_id = 5682 AND quantity = 10800);

INSERT INTO quote_quantity_tiers (quote_version_id, case_id, quantity, unit_price, amount, previous_diff_rate)
SELECT 5682, 568, 16200, 10.80, 174960, '-4.4%'
WHERE NOT EXISTS (SELECT 1 FROM quote_quantity_tiers WHERE quote_version_id = 5682 AND quantity = 16200);

INSERT INTO quote_cost_items (quote_version_id, case_id, item_category, vendor_name, amount, note, sort_order)
SELECT 5682, 568, '材料費', '東京ペーパー', 42800, 'A4 コート紙', 1
WHERE NOT EXISTS (SELECT 1 FROM quote_cost_items WHERE quote_version_id = 5682 AND item_category = '材料費');

INSERT INTO quote_cost_items (quote_version_id, case_id, item_category, vendor_name, amount, note, sort_order)
SELECT 5682, 568, '加工費', '内製', 15600, '断裁・折り', 2
WHERE NOT EXISTS (SELECT 1 FROM quote_cost_items WHERE quote_version_id = 5682 AND item_category = '加工費');

INSERT INTO quote_cost_calculations
  (cost_calc_id, case_id, quote_instruction_id, quantity_tier, sales_unit_price, sales_amount, cost_total, gross_profit, gross_margin_rate, status)
SELECT 568, 568, 568, 10800, 11.80, 127440, 74000, 53440, 0.4193, 'CALCULATED'
WHERE NOT EXISTS (SELECT 1 FROM quote_cost_calculations WHERE cost_calc_id = 568);

INSERT INTO quote_documents
  (quote_document_id, case_id, cost_calc_id, customer_name, product_name, spec_summary, quantity, unit_price, total_amount, status, confirmation_token, remark)
SELECT 568, 568, 568, '株式会社山田商事', 'A4チラシ', 'A4 / コート紙 / オフセット / 断裁', 10800, 11.80, 127440, 'PENDING_CUSTOMER_CONFIRMATION', 'demo-quote-token-568', '概算見積書'
WHERE NOT EXISTS (SELECT 1 FROM quote_documents WHERE quote_document_id = 568);

INSERT INTO quote_confirmations (confirmation_token, quote_document_id, case_id, decision)
SELECT 'demo-quote-token-568', 568, 568, 'PENDING'
WHERE NOT EXISTS (SELECT 1 FROM quote_confirmations WHERE confirmation_token = 'demo-quote-token-568');

INSERT INTO production_artwork_data
  (artwork_data_id, case_id, product_name, design_count, expected_quantity, artwork_data_url, proof_color_notes, proof_quantity_notes, delivery_schedule_notes, customer_comment, registered_by)
SELECT 568, 568, 'A4チラシ', 3, 10800, 'minio://tcp-erp/demo/artwork_ai.zip', '青を5%抑える', '校正品 7 部', '2025/06/02 まで', 'サンプル作成へ進行', 1
WHERE NOT EXISTS (SELECT 1 FROM production_artwork_data WHERE artwork_data_id = 568);

INSERT INTO production_proof_requests
  (proof_request_id, case_id, artwork_data_id, management_no, request_date, requested_by, assignee_name, product_name, part_sizes_text, design_count, planned_delivery_date, planned_quantity, direct_ship_flag, pattern_output_flag, machine_mode, color_setting_notes, proof_arrival_desired_at, required_quantity, accessories_notes, proof_spec_notes, shipping_address_notes, remark, status)
SELECT 128, 568, 568, 'PR-2025-00128', DATE '2025-05-26', 1, '田中 健', 'A4チラシ', 'A4', 3, DATE '2025-06-02', '7部', FALSE, TRUE, 'オフセット', '青を5%抑える', '2025/06/02 午前', '顧客3/営業1/社内2/その他1', 'なし', '第2回校正', '株式会社山田商事 本社', '色調整後の再校正', 'REQUESTED'
WHERE NOT EXISTS (SELECT 1 FROM production_proof_requests WHERE proof_request_id = 128);

INSERT INTO production_proof_handoffs
  (proof_handoff_id, proof_request_id, case_id, prepress_status, factory_share_status, shared_at, shared_by, assignee_name)
SELECT 128, 128, 568, '確認待ち', '未共有', NULL, NULL, '田中 健'
WHERE NOT EXISTS (SELECT 1 FROM production_proof_handoffs WHERE proof_handoff_id = 128);

INSERT INTO production_proof_receivings
  (proof_receiving_id, proof_request_id, case_id, received_date, receiver_name, received_quantity, appearance_result, tracking_no, delivery_company, shipped_date, arrived_date, status, remark)
SELECT 128, 128, 568, DATE '2025-06-03', '山田 太郎', 7, '問題なし', 'YK-20250602-128', 'ヤマト運輸', DATE '2025-06-02', DATE '2025-06-03', '顧客反馈待ち', '外観確認済み'
WHERE NOT EXISTS (SELECT 1 FROM production_proof_receivings WHERE proof_receiving_id = 128);

INSERT INTO production_proof_sorting_destinations (proof_receiving_id, destination_name, quantity, delivery_method, status)
SELECT 128, '顧客向け', 3, 'ヤマト便', '出荷待ち'
WHERE NOT EXISTS (SELECT 1 FROM production_proof_sorting_destinations WHERE proof_receiving_id = 128 AND destination_name = '顧客向け');

INSERT INTO production_proof_sorting_destinations (proof_receiving_id, destination_name, quantity, delivery_method, status)
SELECT 128, '営業保管', 1, '社内保管', '受入済み'
WHERE NOT EXISTS (SELECT 1 FROM production_proof_sorting_destinations WHERE proof_receiving_id = 128 AND destination_name = '営業保管');

INSERT INTO quote_final_estimates
  (final_estimate_id, case_id, final_quantity, unit_price, subtotal_amount, tax_amount, total_amount, production_route, shipping_scheduled_date, status, remark)
SELECT 568, 568, 10800, 11.80, 127440, 12744, 140184, '自社工場', DATE '2025-06-18', '最終見積待ち', '0426 demo 最終見積'
WHERE NOT EXISTS (SELECT 1 FROM quote_final_estimates WHERE final_estimate_id = 568);

INSERT INTO production_plate_releases
  (plate_release_id, case_id, proof_request_id, approval_content, final_spec, mass_quantity, delivery_schedule, production_route, factory_id, status, released_by, released_at)
SELECT 568, 568, 128, '校了内容登録済み', 'A4 / コート紙 / オフセット / 断裁', 10800, '2025/06/18 出荷予定', '自社工場', 1, '下版済み', 1, TIMESTAMP '2025-06-10 09:00:00'
WHERE NOT EXISTS (SELECT 1 FROM production_plate_releases WHERE plate_release_id = 568);

INSERT INTO production_instructions
  (production_instruction_id, case_id, plate_release_id, factory_id, notification_method, status, created_by, sent_at)
SELECT 568, 568, 568, 1, 'システム通知', '送信済み', 1, TIMESTAMP '2025-06-10 10:00:00'
WHERE NOT EXISTS (SELECT 1 FROM production_instructions WHERE production_instruction_id = 568);

INSERT INTO delivery_purchase_receivings
  (purchase_receiving_id, case_id, factory_id, shipped_date, received_date, received_quantity, inspection_result, purchase_order_checked, final_checked, status)
SELECT 568, 568, 1, DATE '2025-06-18', DATE '2025-06-19', 10800, '合格', TRUE, TRUE, '入荷確認済み'
WHERE NOT EXISTS (SELECT 1 FROM delivery_purchase_receivings WHERE purchase_receiving_id = 568);

INSERT INTO delivery_purchase_imports
  (purchase_import_id, case_id, purchase_receiving_id, voucher_no, import_status, imported_by, imported_at)
SELECT 568, 568, 568, 'PU-2025-00921', '取込済み', 1, TIMESTAMP '2025-06-19 09:30:00'
WHERE NOT EXISTS (SELECT 1 FROM delivery_purchase_imports WHERE purchase_import_id = 568);

INSERT INTO delivery_customer_orders
  (customer_order_id, case_id, final_estimate_id, order_no, received_status, received_date, received_by, customer_contact_name, amount_checked, quantity_checked, remark)
SELECT 568, 568, 568, NULL, '未受領', NULL, NULL, '山田 一郎', FALSE, FALSE, '顧客発注書待ち'
WHERE NOT EXISTS (SELECT 1 FROM delivery_customer_orders WHERE customer_order_id = 568);

INSERT INTO delivery_sales_imports
  (sales_import_id, case_id, customer_order_id, sales_voucher_no, import_status, aladdin_posting_status)
SELECT 568, 568, 568, NULL, '未取込', '未計上'
WHERE NOT EXISTS (SELECT 1 FROM delivery_sales_imports WHERE sales_import_id = 568);

INSERT INTO delivery_completion_checks (case_id, check_name, detail, status)
SELECT 568, '仕入側完成', 'アラジン仕入データ取込済み', '完了'
WHERE NOT EXISTS (SELECT 1 FROM delivery_completion_checks WHERE case_id = 568 AND check_name = '仕入側完成');

INSERT INTO delivery_completion_checks (case_id, check_name, detail, status)
SELECT 568, '売上側完成', '顧客発注書受領後に売上取込', '未完了'
WHERE NOT EXISTS (SELECT 1 FROM delivery_completion_checks WHERE case_id = 568 AND check_name = '売上側完成');

INSERT INTO core_todos (case_id, todo_no, title, owner_role, status)
SELECT 568, 'QF-2025-00568', '概算の提出依頼', 'SALES', 'OPEN'
WHERE NOT EXISTS (SELECT 1 FROM core_todos WHERE todo_no = 'QF-2025-00568');

INSERT INTO core_business_activities (case_id, actor_name, action_text, activity_type, color, occurred_at)
SELECT 568, '山田 太郎', '概算 V1.1 を作成', 'QUOTE', 'green', TIMESTAMP '2025-05-26 10:24:00'
WHERE NOT EXISTS (SELECT 1 FROM core_business_activities WHERE case_id = 568 AND action_text = '概算 V1.1 を作成');
