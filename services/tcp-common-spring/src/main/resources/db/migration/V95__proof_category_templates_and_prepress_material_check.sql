ALTER TABLE production_proof_request_templates
  ADD COLUMN product_category VARCHAR(120) NULL;

ALTER TABLE production_proof_request_templates
  ADD COLUMN default_for_category BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX idx_proof_request_templates_category
  ON production_proof_request_templates (product_category, default_for_category, status);

ALTER TABLE production_proof_handoffs
  ADD COLUMN prepress_material_checked_flag BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE production_proof_handoffs
  ADD COLUMN prepress_material_checked_at TIMESTAMP NULL;

ALTER TABLE production_proof_handoffs
  ADD COLUMN prepress_material_checked_by BIGINT NULL;

UPDATE production_proof_request_templates
SET product_category = 'アクリル',
    default_for_category = TRUE
WHERE template_id = 1;

UPDATE production_proof_request_template_fields
SET required_flag = TRUE
WHERE template_id = 1
  AND field_key IN ('customerArtworkReceivedAt', 'customerArtworkSourceUrl', 'customerArtworkFileList');

INSERT INTO production_proof_request_templates
  (template_name, owner_user_id, visibility, status, product_category, default_for_category)
SELECT 'バッジ 校正依頼書', NULL, 'PUBLIC', 'ACTIVE', 'バッジ', TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM production_proof_request_templates WHERE template_name = 'バッジ 校正依頼書'
);

INSERT INTO production_proof_request_templates
  (template_name, owner_user_id, visibility, status, product_category, default_for_category)
SELECT 'シール 校正依頼書', NULL, 'PUBLIC', 'ACTIVE', 'シール', TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM production_proof_request_templates WHERE template_name = 'シール 校正依頼書'
);

INSERT INTO production_proof_request_templates
  (template_name, owner_user_id, visibility, status, product_category, default_for_category)
SELECT '汎用 校正依頼書', NULL, 'PUBLIC', 'ACTIVE', NULL, FALSE
WHERE NOT EXISTS (
  SELECT 1 FROM production_proof_request_templates WHERE template_name = '汎用 校正依頼書'
);

INSERT INTO production_proof_request_template_fields
  (template_id, field_key, field_label, value_type, dropdown_category_key, required_flag, default_value, placeholder_text, sort_order)
SELECT t.template_id, f.field_key, f.field_label, f.value_type, f.dropdown_category_key,
       f.required_flag, f.default_value, f.placeholder_text, f.sort_order
FROM production_proof_request_templates t
JOIN (
  SELECT 'customerArtworkReceivedAt' AS field_key, '入稿メール受領日' AS field_label, 'date' AS value_type, NULL AS dropdown_category_key, TRUE AS required_flag, NULL AS default_value, NULL AS placeholder_text, 10 AS sort_order
  UNION ALL SELECT 'customerArtworkSourceUrl', '顧客原稿リンク', 'input', NULL, TRUE, NULL, '例: Box / Google Drive / ギガファイル便 URL', 20
  UNION ALL SELECT 'customerArtworkSourcePassword', 'リンクパスワード', 'input', NULL, FALSE, NULL, '必要な場合のみ記入', 30
  UNION ALL SELECT 'customerArtworkFileList', '受領ファイル一覧', 'textarea', NULL, TRUE, NULL, 'メール本文、添付ファイル名、入稿リンク内ファイルを記録', 40
  UNION ALL SELECT 'plannedDeliveryDate', '予定納期', 'date', NULL, FALSE, NULL, NULL, 50
  UNION ALL SELECT 'plannedQuantity', '予定数量', 'input', NULL, FALSE, NULL, '例: 1,000pcs', 60
  UNION ALL SELECT 'requiredQuantity', '必要個数', 'input', NULL, FALSE, NULL, '例: 各色3個', 70
  UNION ALL SELECT 'badgeSpec', 'バッジ仕様', 'textarea', NULL, FALSE, NULL, 'サイズ、形状、金具、表面加工など', 100
  UNION ALL SELECT 'pinType', 'ピン / 付属仕様', 'input', NULL, FALSE, NULL, '例: 安全ピン / ボールチェーン', 110
  UNION ALL SELECT 'proofSpecNotes', '校正仕様指示 / 注意事項', 'textarea', NULL, FALSE, NULL, NULL, 200
  UNION ALL SELECT 'prepressCheckNote', '制版確認メモ', 'textarea', NULL, FALSE, NULL, 'リンク内資料を確認した内容、工場共有前の注意点', 210
  UNION ALL SELECT 'sampleDesign', '顧客原稿 / 校正資料', 'file', NULL, FALSE, NULL, NULL, 220
) f
WHERE t.template_name = 'バッジ 校正依頼書'
ON DUPLICATE KEY UPDATE
  field_label = VALUES(field_label),
  value_type = VALUES(value_type),
  dropdown_category_key = VALUES(dropdown_category_key),
  required_flag = VALUES(required_flag),
  default_value = VALUES(default_value),
  placeholder_text = VALUES(placeholder_text),
  sort_order = VALUES(sort_order);

INSERT INTO production_proof_request_template_fields
  (template_id, field_key, field_label, value_type, dropdown_category_key, required_flag, default_value, placeholder_text, sort_order)
SELECT t.template_id, f.field_key, f.field_label, f.value_type, f.dropdown_category_key,
       f.required_flag, f.default_value, f.placeholder_text, f.sort_order
FROM production_proof_request_templates t
JOIN (
  SELECT 'customerArtworkReceivedAt' AS field_key, '入稿メール受領日' AS field_label, 'date' AS value_type, NULL AS dropdown_category_key, TRUE AS required_flag, NULL AS default_value, NULL AS placeholder_text, 10 AS sort_order
  UNION ALL SELECT 'customerArtworkSourceUrl', '顧客原稿リンク', 'input', NULL, TRUE, NULL, '例: Box / Google Drive / ギガファイル便 URL', 20
  UNION ALL SELECT 'customerArtworkSourcePassword', 'リンクパスワード', 'input', NULL, FALSE, NULL, '必要な場合のみ記入', 30
  UNION ALL SELECT 'customerArtworkFileList', '受領ファイル一覧', 'textarea', NULL, TRUE, NULL, 'メール本文、添付ファイル名、入稿リンク内ファイルを記録', 40
  UNION ALL SELECT 'plannedDeliveryDate', '予定納期', 'date', NULL, FALSE, NULL, NULL, 50
  UNION ALL SELECT 'plannedQuantity', '予定数量', 'input', NULL, FALSE, NULL, '例: 1,000pcs', 60
  UNION ALL SELECT 'requiredQuantity', '必要個数', 'input', NULL, FALSE, NULL, '例: 各色3個', 70
  UNION ALL SELECT 'stickerMaterial', 'シール素材', 'input', NULL, FALSE, NULL, '例: PET / ユポ / 紙', 100
  UNION ALL SELECT 'stickerFinish', '表面加工', 'input', NULL, FALSE, NULL, '例: PP / マット / なし', 110
  UNION ALL SELECT 'cutLine', 'カットライン / 台紙仕様', 'textarea', NULL, FALSE, NULL, 'ハーフカット、台紙サイズ、抜き方向など', 120
  UNION ALL SELECT 'proofSpecNotes', '校正仕様指示 / 注意事項', 'textarea', NULL, FALSE, NULL, NULL, 200
  UNION ALL SELECT 'prepressCheckNote', '制版確認メモ', 'textarea', NULL, FALSE, NULL, 'リンク内資料を確認した内容、工場共有前の注意点', 210
  UNION ALL SELECT 'sampleDesign', '顧客原稿 / 校正資料', 'file', NULL, FALSE, NULL, NULL, 220
) f
WHERE t.template_name = 'シール 校正依頼書'
ON DUPLICATE KEY UPDATE
  field_label = VALUES(field_label),
  value_type = VALUES(value_type),
  dropdown_category_key = VALUES(dropdown_category_key),
  required_flag = VALUES(required_flag),
  default_value = VALUES(default_value),
  placeholder_text = VALUES(placeholder_text),
  sort_order = VALUES(sort_order);

INSERT INTO production_proof_request_template_fields
  (template_id, field_key, field_label, value_type, dropdown_category_key, required_flag, default_value, placeholder_text, sort_order)
SELECT t.template_id, f.field_key, f.field_label, f.value_type, f.dropdown_category_key,
       f.required_flag, f.default_value, f.placeholder_text, f.sort_order
FROM production_proof_request_templates t
JOIN (
  SELECT 'customerArtworkReceivedAt' AS field_key, '入稿メール受領日' AS field_label, 'date' AS value_type, NULL AS dropdown_category_key, TRUE AS required_flag, NULL AS default_value, NULL AS placeholder_text, 10 AS sort_order
  UNION ALL SELECT 'customerArtworkSourceUrl', '顧客原稿リンク', 'input', NULL, TRUE, NULL, '例: Box / Google Drive / ギガファイル便 URL', 20
  UNION ALL SELECT 'customerArtworkSourcePassword', 'リンクパスワード', 'input', NULL, FALSE, NULL, '必要な場合のみ記入', 30
  UNION ALL SELECT 'customerArtworkFileList', '受領ファイル一覧', 'textarea', NULL, TRUE, NULL, 'メール本文、添付ファイル名、入稿リンク内ファイルを記録', 40
  UNION ALL SELECT 'plannedDeliveryDate', '予定納期', 'date', NULL, FALSE, NULL, NULL, 50
  UNION ALL SELECT 'plannedQuantity', '予定数量', 'input', NULL, FALSE, NULL, '例: 1,000pcs', 60
  UNION ALL SELECT 'requiredQuantity', '必要個数', 'input', NULL, FALSE, NULL, '例: 各色3個', 70
  UNION ALL SELECT 'productProofSpec', '商品別校正仕様', 'textarea', NULL, FALSE, NULL, '商品カテゴリ固有の注意点を記録', 100
  UNION ALL SELECT 'proofSpecNotes', '校正仕様指示 / 注意事項', 'textarea', NULL, FALSE, NULL, NULL, 200
  UNION ALL SELECT 'prepressCheckNote', '制版確認メモ', 'textarea', NULL, FALSE, NULL, 'リンク内資料を確認した内容、工場共有前の注意点', 210
  UNION ALL SELECT 'sampleDesign', '顧客原稿 / 校正資料', 'file', NULL, FALSE, NULL, NULL, 220
) f
WHERE t.template_name = '汎用 校正依頼書'
ON DUPLICATE KEY UPDATE
  field_label = VALUES(field_label),
  value_type = VALUES(value_type),
  dropdown_category_key = VALUES(dropdown_category_key),
  required_flag = VALUES(required_flag),
  default_value = VALUES(default_value),
  placeholder_text = VALUES(placeholder_text),
  sort_order = VALUES(sort_order);
