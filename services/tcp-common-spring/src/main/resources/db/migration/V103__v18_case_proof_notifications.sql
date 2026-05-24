CREATE TABLE IF NOT EXISTS platform_notifications (
  notification_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  recipient_user_id BIGINT NOT NULL,
  recipient_role_code VARCHAR(64) NOT NULL,
  title VARCHAR(200) NOT NULL,
  body VARCHAR(1000) NULL,
  business_object_type VARCHAR(80) NOT NULL,
  business_object_id VARCHAR(120) NOT NULL,
  jump_path VARCHAR(500) NOT NULL,
  read_at TIMESTAMP NULL,
  created_by BIGINT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_platform_notifications_recipient (recipient_user_id, read_at, notification_id),
  INDEX idx_platform_notifications_object (business_object_type, business_object_id)
);

CREATE TABLE IF NOT EXISTS production_proof_sample_item_colors (
  color_candidate_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  sample_item_id BIGINT NOT NULL,
  proof_request_id BIGINT NOT NULL,
  case_id BIGINT NOT NULL,
  color_name VARCHAR(160) NOT NULL,
  planned_quantity INT NOT NULL DEFAULT 0,
  final_selected BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_proof_sample_item_colors_item (sample_item_id, sort_order, color_candidate_id),
  INDEX idx_proof_sample_item_colors_proof (proof_request_id, sample_item_id)
);

INSERT INTO production_proof_sample_item_colors
  (sample_item_id, proof_request_id, case_id, color_name, planned_quantity, final_selected, sort_order)
SELECT i.sample_item_id,
       i.proof_request_id,
       i.case_id,
       '標準色',
       coalesce(i.planned_quantity, 0),
       false,
       10
FROM production_proof_sample_items i
WHERE NOT EXISTS (
  SELECT 1
  FROM production_proof_sample_item_colors c
  WHERE c.sample_item_id = i.sample_item_id
);

UPDATE production_proof_sample_feedback_items
SET decision = 'NG',
    reason = CASE
      WHEN reason IS NULL OR reason = '' THEN '旧判定をNGとして再確認'
      ELSE reason
    END
WHERE decision NOT IN ('OK', 'NG');

UPDATE platform_dropdown_options
SET status = 'INACTIVE',
    updated_at = CURRENT_TIMESTAMP
WHERE category_key = 'proof.sample_feedback'
  AND option_code NOT IN ('OK', 'NG');

UPDATE platform_dropdown_options
SET field_label = '顧客柄判定',
    sort_order = CASE option_code WHEN 'OK' THEN 10 WHEN 'NG' THEN 20 ELSE sort_order END,
    remark = CASE
      WHEN option_code = 'OK' THEN 'この柄は校了。下版・生産連絡へ反映できます'
      WHEN option_code = 'NG' THEN 'NG理由を記録し、次回校正へ引き継ぎます'
      ELSE remark
    END,
    updated_at = CURRENT_TIMESTAMP
WHERE category_key = 'proof.sample_feedback'
  AND option_code IN ('OK', 'NG');

UPDATE platform_dropdown_options
SET main_menu_label = '案件管理',
    updated_at = CURRENT_TIMESTAMP
WHERE main_menu_label IN ('見積案件', '見積案件管理');

UPDATE platform_dropdown_options
SET sub_menu_label = '案件一覧',
    updated_at = CURRENT_TIMESTAMP
WHERE sub_menu_label = '見積案件一覧';

UPDATE platform_dropdown_options
SET page_label = '案件一覧',
    updated_at = CURRENT_TIMESTAMP
WHERE page_label = '見積案件一覧';
