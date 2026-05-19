ALTER TABLE core_cases
  ADD COLUMN product_id BIGINT NULL;

ALTER TABLE core_cases
  ADD COLUMN spec_template_id BIGINT NULL;

UPDATE core_cases c
SET product_id = (
  SELECT p.product_id
  FROM platform_products p
  WHERE p.product_name = c.product_name
    AND (c.product_category IS NULL OR c.product_category = '' OR p.product_category = c.product_category)
  ORDER BY CASE WHEN p.product_category = c.product_category THEN 0 ELSE 1 END, p.product_id
  LIMIT 1
)
WHERE product_id IS NULL;

CREATE TABLE IF NOT EXISTS platform_spec_templates (
  spec_template_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  template_code VARCHAR(80) NOT NULL UNIQUE,
  template_name VARCHAR(200) NOT NULL,
  customer_id BIGINT NOT NULL,
  product_id BIGINT NOT NULL,
  cost_grid_template_version_id BIGINT NULL,
  size_spec VARCHAR(500) NULL,
  material VARCHAR(500) NULL,
  print_method VARCHAR(500) NULL,
  packing_method VARCHAR(500) NULL,
  supplied_materials VARCHAR(1000) NULL,
  manufacturing_notes VARCHAR(1000) NULL,
  final_spec_note VARCHAR(1000) NULL,
  label_title VARCHAR(300) NULL,
  production_note VARCHAR(1000) NULL,
  delivery_note VARCHAR(1000) NULL,
  delivery_address_text VARCHAR(2000) NULL,
  delivery_note_type VARCHAR(40) NULL,
  custom_carton_label_required BOOLEAN NOT NULL DEFAULT FALSE,
  packing_instruction VARCHAR(2000) NULL,
  type_detail_text VARCHAR(4000) NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_platform_spec_templates_customer_product (customer_id, product_id),
  INDEX idx_platform_spec_templates_match (customer_id, product_id, status, sort_order)
);

ALTER TABLE production_delivery_packages
  ADD COLUMN spec_template_id BIGINT NULL;

ALTER TABLE production_product_specifications
  ADD COLUMN spec_template_id BIGINT NULL;

INSERT INTO platform_customers
  (customer_code, customer_name, customer_short_name, status, remark)
SELECT 'MOVIC', 'MOVIC', 'MOVIC', 'ACTIVE', 'V11 仕様テンプレート試点'
WHERE NOT EXISTS (
  SELECT 1 FROM platform_customers WHERE customer_code = 'MOVIC'
);

INSERT INTO platform_customer_billing_settings
  (customer_id, payment_terms, payment_type, status)
SELECT c.customer_id, NULL, NULL, 'ACTIVE'
FROM platform_customers c
WHERE c.customer_code = 'MOVIC'
  AND NOT EXISTS (
    SELECT 1 FROM platform_customer_billing_settings b WHERE b.customer_id = c.customer_id
  );

INSERT INTO platform_products
  (product_code, product_category, product_name, size_text, material, print_method, process_method,
   default_production_route, item_name1, item_name2, default_packing_type, qty_per_case, status)
SELECT 'ACRYLIC-STAND', 'アクリル', 'アクリルスタンド', '案件別指定', 'アクリル', 'UV印刷', 'カット・組立',
       'OUTSOURCED_FACTORY', 'アクリルスタンド', NULL, 'CARTON', 100, 'ACTIVE'
WHERE NOT EXISTS (
  SELECT 1 FROM platform_products WHERE product_code = 'ACRYLIC-STAND'
);

INSERT INTO platform_spec_templates
  (template_code, template_name, customer_id, product_id, cost_grid_template_version_id,
   size_spec, material, print_method, packing_method, supplied_materials, manufacturing_notes,
   final_spec_note, label_title, production_note, delivery_note, delivery_address_text,
   delivery_note_type, custom_carton_label_required, packing_instruction, type_detail_text,
   status, sort_order)
SELECT 'ACRYLIC_MOVIC',
       'アクリル_MOVIC',
       c.customer_id,
       p.product_id,
       (
         SELECT template_version_id
         FROM quote_cost_grid_template_versions
         WHERE status = 'PUBLISHED'
         ORDER BY template_version_id
         LIMIT 1
       ),
       '案件別サイズ指定',
       '透明アクリル',
       'UV印刷',
       'OPP袋入れ / 台紙同梱',
       '支給資材は原価計算の支給資材明細を確認',
       'MOVIC向けアクリル商品の標準仕様。色校正結果と下版データを優先して確認。',
       'アクリル_MOVIC 標準仕様テンプレートから反映',
       'MOVIC アクリル',
       'MOVIC向け標準生産注意事項を確認',
       '用途別納品書を作成',
       NULL,
       'TEMPORARY',
       TRUE,
       '数量別に梱包数とラベル用途を確認',
       'アクリル / MOVIC 標準',
       'ACTIVE',
       10
FROM platform_customers c
JOIN platform_products p ON p.product_code = 'ACRYLIC-STAND'
WHERE c.customer_code = 'MOVIC'
  AND NOT EXISTS (
    SELECT 1 FROM platform_spec_templates WHERE template_code = 'ACRYLIC_MOVIC'
  );

UPDATE core_cases c
SET spec_template_id = (
  SELECT t.spec_template_id
  FROM platform_spec_templates t
  WHERE t.customer_id = c.customer_id
    AND t.product_id = c.product_id
    AND t.status = 'ACTIVE'
  ORDER BY t.sort_order, t.spec_template_id
  LIMIT 1
)
WHERE c.spec_template_id IS NULL
  AND c.customer_id IS NOT NULL
  AND c.product_id IS NOT NULL;

CREATE INDEX idx_core_cases_product ON core_cases (product_id);
CREATE INDEX idx_core_cases_spec_template ON core_cases (spec_template_id);
