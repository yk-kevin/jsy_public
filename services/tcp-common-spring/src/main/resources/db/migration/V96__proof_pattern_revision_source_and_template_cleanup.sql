ALTER TABLE production_proof_sample_items
  ADD COLUMN revision_source_sample_item_id BIGINT NULL;

CREATE INDEX idx_proof_sample_items_revision_source
  ON production_proof_sample_items (revision_source_sample_item_id);

UPDATE production_proof_request_templates
SET template_name = 'アクリル 校正依頼書（印西作業分）',
    product_category = 'アクリル',
    default_for_category = TRUE
WHERE template_id = 1;

UPDATE production_proof_request_templates
SET template_name = '缶バッジ 校正依頼書',
    product_category = '缶バッジ',
    default_for_category = TRUE
WHERE template_name = 'バッジ 校正依頼書';

INSERT INTO production_proof_request_templates
  (template_name, owner_user_id, visibility, status, product_category, default_for_category)
SELECT '缶バッジ 校正依頼書', NULL, 'PUBLIC', 'ACTIVE', '缶バッジ', TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM production_proof_request_templates WHERE template_name = '缶バッジ 校正依頼書'
);

INSERT INTO production_proof_request_template_fields
  (template_id, field_key, field_label, value_type, dropdown_category_key, required_flag, default_value, placeholder_text, sort_order)
SELECT t.template_id, f.field_key, f.field_label, f.value_type, f.dropdown_category_key,
       f.required_flag, f.default_value, f.placeholder_text, f.sort_order
FROM production_proof_request_templates t
JOIN (
  SELECT 'customerArtworkReceivedAt' AS field_key, '入稿メール受領日' AS field_label, 'date' AS value_type, NULL AS dropdown_category_key, TRUE AS required_flag, NULL AS default_value, NULL AS placeholder_text, 10 AS sort_order
  UNION ALL SELECT 'customerArtworkSourceUrl', '顧客原稿リンク', 'input', NULL, TRUE, NULL, '例: ERP添付ファイル / 社内保管場所', 20
  UNION ALL SELECT 'customerArtworkFileList', '受領ファイル一覧', 'textarea', NULL, TRUE, NULL, 'メール本文、添付ファイル名、入稿ファイルを記録', 40
  UNION ALL SELECT 'plannedDeliveryDate', '予定納期', 'date', NULL, FALSE, NULL, NULL, 50
  UNION ALL SELECT 'plannedQuantity', '予定数量', 'input', NULL, FALSE, NULL, '例: 1,000pcs', 60
  UNION ALL SELECT 'requiredQuantity', '必要個数', 'input', NULL, FALSE, NULL, '例: 各パタン 3個', 70
  UNION ALL SELECT 'badgeSpec', '缶バッジ仕様', 'textarea', NULL, FALSE, NULL, 'サイズ、形状、金具、表面加工、台紙有無など', 100
  UNION ALL SELECT 'pinType', 'ピン / 付属仕様', 'input', NULL, FALSE, NULL, '例: 安全ピン / ボールチェーン', 110
  UNION ALL SELECT 'proofSpecNotes', '校正仕様指示 / 注意事項', 'textarea', NULL, FALSE, NULL, '色味確認、印刷位置、表面加工など', 200
  UNION ALL SELECT 'prepressCheckNote', '制版確認メモ', 'textarea', NULL, FALSE, NULL, 'ERP添付資料を確認した内容、工場共有前の注意点', 210
  UNION ALL SELECT 'sampleDesign', '顧客原稿添付', 'file', NULL, FALSE, NULL, NULL, 220
) f
WHERE t.template_name = '缶バッジ 校正依頼書'
ON DUPLICATE KEY UPDATE
  field_label = VALUES(field_label),
  value_type = VALUES(value_type),
  dropdown_category_key = VALUES(dropdown_category_key),
  required_flag = VALUES(required_flag),
  default_value = VALUES(default_value),
  placeholder_text = VALUES(placeholder_text),
  sort_order = VALUES(sort_order);

UPDATE production_proof_request_template_fields
SET field_label = '顧客原稿添付'
WHERE field_key = 'sampleDesign';

UPDATE production_proof_request_values
SET field_label = '顧客原稿添付'
WHERE field_key = 'sampleDesign';
