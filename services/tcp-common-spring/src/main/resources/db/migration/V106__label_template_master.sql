CREATE TABLE IF NOT EXISTS platform_label_templates (
  label_template_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  template_code VARCHAR(80) NOT NULL UNIQUE,
  template_name VARCHAR(200) NOT NULL,
  label_purpose VARCHAR(40) NOT NULL DEFAULT 'COMMON',
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  sort_order INT NOT NULL DEFAULT 0,
  remark VARCHAR(1000) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_platform_label_templates_purpose (label_purpose, status, sort_order)
);

CREATE TABLE IF NOT EXISTS platform_label_template_fields (
  label_template_field_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  label_template_id BIGINT NOT NULL,
  field_key VARCHAR(80) NOT NULL,
  field_label VARCHAR(120) NOT NULL,
  default_value VARCHAR(500) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_platform_label_template_fields_key (label_template_id, field_key),
  INDEX idx_platform_label_template_fields_template (label_template_id, status, sort_order)
);

INSERT INTO platform_label_templates
  (template_code, template_name, label_purpose, status, sort_order, remark)
SELECT 'STANDARD_4', '4行テンプレート', 'COMMON', 'ACTIVE', 10, 'V28 初期ラベルテンプレート'
WHERE NOT EXISTS (
  SELECT 1 FROM platform_label_templates WHERE template_code = 'STANDARD_4'
);

INSERT INTO platform_label_templates
  (template_code, template_name, label_purpose, status, sort_order, remark)
SELECT 'STANDARD_5', '5行テンプレート', 'COMMON', 'ACTIVE', 20, 'V28 初期ラベルテンプレート'
WHERE NOT EXISTS (
  SELECT 1 FROM platform_label_templates WHERE template_code = 'STANDARD_5'
);

INSERT INTO platform_label_templates
  (template_code, template_name, label_purpose, status, sort_order, remark)
SELECT 'STANDARD_6', '6行テンプレート', 'COMMON', 'ACTIVE', 30, 'V28 初期ラベルテンプレート'
WHERE NOT EXISTS (
  SELECT 1 FROM platform_label_templates WHERE template_code = 'STANDARD_6'
);

INSERT INTO platform_label_template_fields
  (label_template_id, field_key, field_label, default_value, sort_order, status)
SELECT t.label_template_id, x.field_key, x.field_label, x.default_value, x.sort_order, 'ACTIVE'
FROM platform_label_templates t
JOIN (
  SELECT 'title' AS field_key, 'タイトル' AS field_label, NULL AS default_value, 10 AS sort_order
  UNION ALL SELECT 'productName', '柄名 / 商品名', NULL, 20
  UNION ALL SELECT 'janCode', '価格タグコード', NULL, 30
  UNION ALL SELECT 'cartonCount', '箱入数', '個', 40
) x ON 1 = 1
WHERE t.template_code = 'STANDARD_4'
  AND NOT EXISTS (
    SELECT 1
    FROM platform_label_template_fields f
    WHERE f.label_template_id = t.label_template_id
      AND f.field_key = x.field_key
  );

INSERT INTO platform_label_template_fields
  (label_template_id, field_key, field_label, default_value, sort_order, status)
SELECT t.label_template_id, x.field_key, x.field_label, x.default_value, x.sort_order, 'ACTIVE'
FROM platform_label_templates t
JOIN (
  SELECT 'title' AS field_key, 'タイトル' AS field_label, NULL AS default_value, 10 AS sort_order
  UNION ALL SELECT 'productName', '柄名 / 商品名', NULL, 20
  UNION ALL SELECT 'janCode', '価格タグコード', NULL, 30
  UNION ALL SELECT 'cartonCount', '箱入数', '個', 40
  UNION ALL SELECT 'managementNo', '管理番号', NULL, 50
) x ON 1 = 1
WHERE t.template_code = 'STANDARD_5'
  AND NOT EXISTS (
    SELECT 1
    FROM platform_label_template_fields f
    WHERE f.label_template_id = t.label_template_id
      AND f.field_key = x.field_key
  );

INSERT INTO platform_label_template_fields
  (label_template_id, field_key, field_label, default_value, sort_order, status)
SELECT t.label_template_id, x.field_key, x.field_label, x.default_value, x.sort_order, 'ACTIVE'
FROM platform_label_templates t
JOIN (
  SELECT 'title' AS field_key, 'タイトル' AS field_label, NULL AS default_value, 10 AS sort_order
  UNION ALL SELECT 'productName', '柄名 / 商品名', NULL, 20
  UNION ALL SELECT 'janCode', '価格タグコード', NULL, 30
  UNION ALL SELECT 'cartonCount', '箱入数', '個', 40
  UNION ALL SELECT 'managementNo', '管理番号', NULL, 50
  UNION ALL SELECT 'deliveryDate', '納品希望日', NULL, 60
) x ON 1 = 1
WHERE t.template_code = 'STANDARD_6'
  AND NOT EXISTS (
    SELECT 1
    FROM platform_label_template_fields f
    WHERE f.label_template_id = t.label_template_id
      AND f.field_key = x.field_key
  );
