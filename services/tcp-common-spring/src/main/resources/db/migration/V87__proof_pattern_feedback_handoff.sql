INSERT INTO platform_dropdown_options
  (category_key, main_menu_label, sub_menu_label, page_label, field_label, option_code, option_label, sort_order, status, remark)
VALUES
  ('proof.sample_feedback', '校正依頼', '校正品受入・仕分け', '校正品受入・仕分け', '顧客パタン判定', 'OK', 'OK', 10, 'ACTIVE', 'このパタンは校了。下版・生産連絡へ反映できます'),
  ('proof.sample_feedback', '校正依頼', '校正品受入・仕分け', '校正品受入・仕分け', '顧客パタン判定', 'PARTIAL_OK', '部分OK', 20, 'ACTIVE', 'OK範囲とNG理由を記録し、次回校正へ引き継ぎます'),
  ('proof.sample_feedback', '校正依頼', '校正品受入・仕分け', '校正品受入・仕分け', '顧客パタン判定', 'NG', 'NG', 30, 'ACTIVE', 'NG理由を記録し、次回校正へ引き継ぎます')
ON DUPLICATE KEY UPDATE
  main_menu_label = VALUES(main_menu_label),
  sub_menu_label = VALUES(sub_menu_label),
  page_label = VALUES(page_label),
  field_label = VALUES(field_label),
  option_label = VALUES(option_label),
  sort_order = VALUES(sort_order),
  status = VALUES(status),
  remark = VALUES(remark);

UPDATE platform_dropdown_options
SET status = 'INACTIVE'
WHERE category_key = 'proof.sample_feedback'
  AND option_code NOT IN ('OK', 'PARTIAL_OK', 'NG');

UPDATE production_proof_sample_feedback_items
SET decision = 'NG'
WHERE decision = 'REMAKE';

INSERT INTO production_proof_request_template_fields
  (template_id, field_key, field_label, value_type, dropdown_category_key, required_flag, default_value, placeholder_text, sort_order)
VALUES
  (1, 'customerArtworkReceivedAt', '入稿メール受領日', 'date', NULL, FALSE, NULL, NULL, 6),
  (1, 'customerArtworkSourceUrl', '顧客原稿リンク', 'input', NULL, FALSE, NULL, '例: Box / Google Drive / ギガファイル便 URL', 7),
  (1, 'customerArtworkSourcePassword', 'リンクパスワード', 'input', NULL, FALSE, NULL, '必要な場合のみ記入', 8),
  (1, 'customerArtworkFileList', '受領ファイル一覧', 'textarea', NULL, FALSE, NULL, 'メール本文、添付ファイル名、入稿リンク内ファイルを記録', 9),
  (1, 'prepressCheckNote', '制版確認メモ', 'textarea', NULL, FALSE, NULL, '制版がリンク内資料を確認した内容、工場共有前の注意点', 245),
  (1, 'sampleOmissionReason', 'サンプル提出不要時の変更点', 'textarea', NULL, FALSE, NULL, '再校正でサンプル提出不要の場合、変更箇所と確認方法を記録', 246)
ON DUPLICATE KEY UPDATE
  field_label = VALUES(field_label),
  value_type = VALUES(value_type),
  dropdown_category_key = VALUES(dropdown_category_key),
  required_flag = VALUES(required_flag),
  default_value = VALUES(default_value),
  placeholder_text = VALUES(placeholder_text),
  sort_order = VALUES(sort_order);

UPDATE production_proof_request_template_fields
SET field_label = '顧客原稿 / 校正資料'
WHERE template_id = 1
  AND field_key = 'sampleDesign';
