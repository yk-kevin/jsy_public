CREATE TABLE IF NOT EXISTS production_proof_request_templates (
  template_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  template_name VARCHAR(160) NOT NULL,
  owner_user_id BIGINT NULL,
  visibility VARCHAR(40) NOT NULL DEFAULT 'PRIVATE',
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_proof_request_templates_owner (owner_user_id, status),
  INDEX idx_proof_request_templates_visibility (visibility, status)
);

CREATE TABLE IF NOT EXISTS production_proof_request_template_fields (
  field_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  template_id BIGINT NOT NULL,
  field_key VARCHAR(120) NOT NULL,
  field_label VARCHAR(160) NOT NULL,
  value_type VARCHAR(40) NOT NULL,
  dropdown_category_key VARCHAR(120) NULL,
  required_flag BOOLEAN NOT NULL DEFAULT FALSE,
  default_value VARCHAR(1000) NULL,
  placeholder_text VARCHAR(300) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_proof_template_field_key (template_id, field_key),
  INDEX idx_proof_template_fields_template (template_id, sort_order, field_id)
);

CREATE TABLE IF NOT EXISTS production_proof_request_values (
  value_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  proof_request_id BIGINT NOT NULL,
  template_id BIGINT NOT NULL,
  field_key VARCHAR(120) NOT NULL,
  field_label VARCHAR(160) NOT NULL,
  value_type VARCHAR(40) NOT NULL,
  dropdown_category_key VARCHAR(120) NULL,
  value_text VARCHAR(2000) NULL,
  file_id BIGINT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  updated_by BIGINT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_proof_request_value_field (proof_request_id, field_key),
  INDEX idx_proof_request_values_template (template_id),
  INDEX idx_proof_request_values_file (file_id)
);

INSERT INTO platform_dropdown_options
  (category_key, main_menu_label, sub_menu_label, page_label, field_label, option_code, option_label, sort_order, status, remark)
VALUES
  ('proof.template_field_type', 'マスタ管理', '校正依頼テンプレート', '校正依頼テンプレート', '項目タイプ', 'input', '入力欄', 10, 'ACTIVE', '校正依頼書テンプレート項目タイプ'),
  ('proof.template_field_type', 'マスタ管理', '校正依頼テンプレート', '校正依頼テンプレート', '項目タイプ', 'textarea', '複数行入力', 20, 'ACTIVE', '校正依頼書テンプレート項目タイプ'),
  ('proof.template_field_type', 'マスタ管理', '校正依頼テンプレート', '校正依頼テンプレート', '項目タイプ', 'select', '選択リスト', 30, 'ACTIVE', '校正依頼書テンプレート項目タイプ'),
  ('proof.template_field_type', 'マスタ管理', '校正依頼テンプレート', '校正依頼テンプレート', '項目タイプ', 'date', '日付', 40, 'ACTIVE', '校正依頼書テンプレート項目タイプ'),
  ('proof.template_field_type', 'マスタ管理', '校正依頼テンプレート', '校正依頼テンプレート', '項目タイプ', 'number', '数値', 50, 'ACTIVE', '校正依頼書テンプレート項目タイプ'),
  ('proof.template_field_type', 'マスタ管理', '校正依頼テンプレート', '校正依頼テンプレート', '項目タイプ', 'file', 'ファイル添付', 60, 'ACTIVE', '校正依頼書テンプレート項目タイプ')
ON DUPLICATE KEY UPDATE
  option_label = VALUES(option_label),
  sort_order = VALUES(sort_order),
  status = VALUES(status),
  remark = VALUES(remark);

INSERT INTO platform_dropdown_options
  (category_key, main_menu_label, sub_menu_label, page_label, field_label, option_code, option_label, sort_order, status, remark)
VALUES
  ('proof.yes_no', '校正依頼', '校正依頼書', '校正依頼書', '有無', 'yes', '有', 10, 'ACTIVE', '校正依頼書 有無'),
  ('proof.yes_no', '校正依頼', '校正依頼書', '校正依頼書', '有無', 'no', '無', 20, 'ACTIVE', '校正依頼書 有無'),
  ('proof.print_density', '校正依頼', '校正依頼書', '校正依頼書', '濃度', 'dark', '濃', 10, 'ACTIVE', '印刷機濃度'),
  ('proof.print_density', '校正依頼', '校正依頼書', '校正依頼書', '濃度', 'middle', '中', 20, 'ACTIVE', '印刷機濃度'),
  ('proof.print_density', '校正依頼', '校正依頼書', '校正依頼書', '濃度', 'light', '淡', 30, 'ACTIVE', '印刷機濃度'),
  ('proof.print_density', '校正依頼', '校正依頼書', '校正依頼書', '濃度', 'red_suppress', '赤み抑え', 40, 'ACTIVE', '印刷機濃度'),
  ('proof.cut_start', '校正依頼', '校正依頼書', '校正依頼書', 'CUT始点', 'customer', 'お客様作成', 10, 'ACTIVE', 'CUT始点'),
  ('proof.cut_start', '校正依頼', '校正依頼書', '校正依頼書', 'CUT始点', 'instruction', '指示あり', 20, 'ACTIVE', 'CUT始点'),
  ('proof.cut_start', '校正依頼', '校正依頼書', '校正依頼書', 'CUT始点', 'omakase', 'お任せ', 30, 'ACTIVE', 'CUT始点'),
  ('proof.white_plate_escape', '校正依頼', '校正依頼書', '校正依頼書', '白版逃げ', 'customer', 'お客様作成', 10, 'ACTIVE', '白版逃げ'),
  ('proof.white_plate_escape', '校正依頼', '校正依頼書', '校正依頼書', '白版逃げ', 'work', '作業あり', 20, 'ACTIVE', '白版逃げ'),
  ('proof.white_plate_escape', '校正依頼', '校正依頼書', '校正依頼書', '白版逃げ', 'none', '無し', 30, 'ACTIVE', '白版逃げ'),
  ('proof.white_print_count', '校正依頼', '校正依頼書', '校正依頼書', '白版印刷回数', 'none', '無し', 10, 'ACTIVE', '白版印刷回数'),
  ('proof.white_print_count', '校正依頼', '校正依頼書', '校正依頼書', '白版印刷回数', '1', '1回', 20, 'ACTIVE', '白版印刷回数'),
  ('proof.white_print_count', '校正依頼', '校正依頼書', '校正依頼書', '白版印刷回数', '2', '2回', 30, 'ACTIVE', '白版印刷回数'),
  ('proof.white_print_count', '校正依頼', '校正依頼書', '校正依頼書', '白版印刷回数', '3', '3回', 40, 'ACTIVE', '白版印刷回数'),
  ('proof.primer_plate', '校正依頼', '校正依頼書', '校正依頼書', 'プライマー版', 'all', '総柄全体', 10, 'ACTIVE', 'プライマー版'),
  ('proof.primer_plate', '校正依頼', '校正依頼書', '校正依頼書', 'プライマー版', 'under_white', '白版下', 20, 'ACTIVE', 'プライマー版'),
  ('proof.primer_plate', '校正依頼', '校正依頼書', '校正依頼書', 'プライマー版', 'other', 'その他', 30, 'ACTIVE', 'プライマー版'),
  ('proof.primer_plate', '校正依頼', '校正依頼書', '校正依頼書', 'プライマー版', 'none', '無し', 40, 'ACTIVE', 'プライマー版'),
  ('proof.print_side', '校正依頼', '校正依頼書', '校正依頼書', '刷り面', 'front', '表刷り', 10, 'ACTIVE', '刷り面'),
  ('proof.print_side', '校正依頼', '校正依頼書', '校正依頼書', '刷り面', 'back', '裏刷り', 20, 'ACTIVE', '刷り面'),
  ('proof.print_side', '校正依頼', '校正依頼書', '校正依頼書', '刷り面', 'flip', '板をひっくり返し', 30, 'ACTIVE', '刷り面'),
  ('proof.acrylic_plate_type', '校正依頼', '校正依頼書', '校正依頼書', 'アクリル板種類', 'mitsubishi_500_330', '三菱・クラレ 3mm(500mm×330mm)', 10, 'ACTIVE', 'アクリル板種類'),
  ('proof.acrylic_plate_type', '校正依頼', '校正依頼書', '校正依頼書', 'アクリル板種類', 'mitsubishi_605_440', '三菱・クラレ 3mm(605mm×440mm)', 20, 'ACTIVE', 'アクリル板種類'),
  ('proof.acrylic_plate_type', '校正依頼', '校正依頼書', '校正依頼書', 'アクリル板種類', 'china_raw_605_440', '中国板（生板）3mm(605mm×440mm)', 30, 'ACTIVE', 'アクリル板種類'),
  ('proof.acrylic_plate_type', '校正依頼', '校正依頼書', '校正依頼書', 'アクリル板種類', 'china_anchor_605_440', '中国板＋アンカー印刷 3mm(605mm×440mm)', 40, 'ACTIVE', 'アクリル板種類'),
  ('proof.acrylic_plate_type', '校正依頼', '校正依頼書', '校正依頼書', 'アクリル板種類', 'other', 'その他', 50, 'ACTIVE', 'アクリル板種類'),
  ('proof.color_adjustment', '校正依頼', '校正依頼書', '校正依頼書', '色調整', 'none', '無し', 10, 'ACTIVE', '色調整'),
  ('proof.color_adjustment', '校正依頼', '校正依頼書', '校正依頼書', '色調整', 'data_modify', 'データを修正', 20, 'ACTIVE', '色調整'),
  ('proof.color_adjustment', '校正依頼', '校正依頼書', '校正依頼書', '色調整', 'machine_setting', '印刷機の設定で調整', 30, 'ACTIVE', '色調整'),
  ('proof.stand_base', '校正依頼', '校正依頼書', '校正依頼書', 'スタンドの台座', 'old', '旧仕様', 10, 'ACTIVE', 'スタンド台座'),
  ('proof.stand_base', '校正依頼', '校正依頼書', '校正依頼書', 'スタンドの台座', 'new', '新仕様', 20, 'ACTIVE', 'スタンド台座'),
  ('proof.stand_base', '校正依頼', '校正依頼書', '校正依頼書', 'スタンドの台座', 'other', 'その他', 30, 'ACTIVE', 'スタンド台座')
ON DUPLICATE KEY UPDATE
  option_label = VALUES(option_label),
  sort_order = VALUES(sort_order),
  status = VALUES(status),
  remark = VALUES(remark);

INSERT INTO production_proof_request_templates
  (template_id, template_name, owner_user_id, visibility, status)
VALUES
  (1, 'アクリル 校正依頼書（印西作業分）', NULL, 'PUBLIC', 'ACTIVE')
ON DUPLICATE KEY UPDATE
  template_name = VALUES(template_name),
  visibility = VALUES(visibility),
  status = VALUES(status);

INSERT INTO production_proof_request_template_fields
  (template_id, field_key, field_label, value_type, dropdown_category_key, required_flag, default_value, placeholder_text, sort_order)
VALUES
  (1, 'plannedDeliveryDate', '予定納期', 'date', NULL, FALSE, NULL, NULL, 10),
  (1, 'plannedQuantity', '予定数量', 'input', NULL, FALSE, NULL, '例: 12,690pcs程度', 20),
  (1, 'proofArrivalDesiredAt', '校正：本社到着希望日', 'input', NULL, FALSE, NULL, '例: 3月4日(水) AM', 30),
  (1, 'requiredQuantity', '必要個数', 'input', NULL, FALSE, NULL, '例: 18種×2パターン×各5部 / 計180個', 40),
  (1, 'accessoriesNotes', '校正時付属品＆個数', 'textarea', NULL, FALSE, NULL, NULL, 50),
  (1, 'directShipping', '直送', 'select', 'proof.yes_no', FALSE, NULL, NULL, 60),
  (1, 'patternOutput', 'パターン出し', 'select', 'proof.yes_no', FALSE, NULL, NULL, 70),
  (1, 'part1Size', 'パーツ①サイズ', 'input', NULL, FALSE, NULL, '例: 横90mm × 縦200mm', 80),
  (1, 'part2Size', 'パーツ②サイズ', 'input', NULL, FALSE, NULL, '例: 横 mm × 縦 mm', 90),
  (1, 'mimakiPrintMode', 'MIMAKI 印刷モード', 'input', NULL, FALSE, NULL, '例: MIMAKIカラー / JAPANカラー', 100),
  (1, 'rolandPrintMode', 'Roland 印刷モード', 'input', NULL, FALSE, NULL, '例: マックスインパクト / プリプレスUS', 110),
  (1, 'mimakiDensity', 'MIMAKI 濃度', 'select', 'proof.print_density', FALSE, NULL, NULL, 120),
  (1, 'rolandDensity', 'Roland 調整', 'input', NULL, FALSE, NULL, '例: データ通り / プラス5まで', 130),
  (1, 'cutStart', 'CUT始点', 'select', 'proof.cut_start', FALSE, NULL, NULL, 140),
  (1, 'whitePlateEscape', '白版逃げ', 'select', 'proof.white_plate_escape', FALSE, NULL, NULL, 150),
  (1, 'whitePrintCount', '白版印刷回数', 'select', 'proof.white_print_count', FALSE, NULL, NULL, 160),
  (1, 'primerPlate', 'プライマー版', 'select', 'proof.primer_plate', FALSE, NULL, NULL, 170),
  (1, 'printSide', '刷り面', 'select', 'proof.print_side', FALSE, NULL, NULL, 180),
  (1, 'backPrint', '裏面刷り', 'select', 'proof.yes_no', FALSE, NULL, NULL, 190),
  (1, 'acrylicPlateType', 'アクリル板種類', 'select', 'proof.acrylic_plate_type', FALSE, NULL, NULL, 200),
  (1, 'colorAdjustment', '色調整', 'select', 'proof.color_adjustment', FALSE, NULL, NULL, 210),
  (1, 'standBase', 'スタンドの台座', 'select', 'proof.stand_base', FALSE, NULL, NULL, 220),
  (1, 'standStopper', 'スタンドの留め', 'select', 'proof.yes_no', FALSE, NULL, NULL, 230),
  (1, 'proofSpecNotes', '校正仕様指示 / 注意事項', 'textarea', NULL, FALSE, NULL, NULL, 240),
  (1, 'shippingAddressNotes', '発送先 / 直送先住所', 'textarea', NULL, FALSE, NULL, NULL, 250),
  (1, 'sampleDesign', '校正品デザイン案', 'file', NULL, FALSE, NULL, NULL, 260),
  (1, 'remark', '備考', 'textarea', NULL, FALSE, NULL, NULL, 270)
ON DUPLICATE KEY UPDATE
  field_label = VALUES(field_label),
  value_type = VALUES(value_type),
  dropdown_category_key = VALUES(dropdown_category_key),
  required_flag = VALUES(required_flag),
  default_value = VALUES(default_value),
  placeholder_text = VALUES(placeholder_text),
  sort_order = VALUES(sort_order);
