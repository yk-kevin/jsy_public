CREATE TABLE IF NOT EXISTS platform_part_material_processors (
  option_processor_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  option_id BIGINT NOT NULL,
  processor_id BIGINT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  remark VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_part_material_processor (option_id, processor_id),
  INDEX idx_part_material_processors_option (option_id, status, sort_order),
  INDEX idx_part_material_processors_processor (processor_id, status)
);

ALTER TABLE platform_supplier_prices ADD COLUMN part_material_option_id BIGINT NULL;
ALTER TABLE platform_supplier_prices ADD COLUMN size_option_id BIGINT NULL;
ALTER TABLE platform_supplier_prices ADD COLUMN print_spec_id BIGINT NULL;
CREATE INDEX idx_supplier_prices_option_processor ON platform_supplier_prices (part_material_option_id, supplier_id, status);
CREATE INDEX idx_supplier_prices_size_print ON platform_supplier_prices (size_option_id, print_spec_id, status);

INSERT INTO platform_factories
  (factory_code, factory_name, factory_type, notification_method, fax_required, system_notification_supported, overseas_import_cost_required, status)
SELECT CONCAT('PROC-', LPAD(o.option_id, 4, '0')), o.default_processor_name, '外包', 'システム通知',
       FALSE, TRUE, FALSE, 'ACTIVE'
FROM platform_part_material_options o
WHERE o.default_processor_name IS NOT NULL
  AND o.default_processor_name <> ''
  AND NOT EXISTS (
    SELECT 1
    FROM platform_factories f
    WHERE f.factory_name = o.default_processor_name
  );

INSERT INTO platform_part_material_processors
  (option_id, processor_id, is_default, sort_order, status, remark)
SELECT o.option_id, f.factory_id, TRUE, 10, 'ACTIVE', '部材・材料マスタの既定加工先から移行'
FROM platform_part_material_options o
JOIN platform_factories f ON f.factory_name = o.default_processor_name
WHERE o.default_processor_name IS NOT NULL
  AND o.default_processor_name <> ''
  AND NOT EXISTS (
    SELECT 1
    FROM platform_part_material_processors x
    WHERE x.option_id = o.option_id AND x.processor_id = f.factory_id
  );

INSERT INTO platform_supplier_prices
  (supplier_id, part_material_option_id, part_id, material_id, size_option_id, print_spec_id, unit, currency, unit_price, valid_from, status, remark)
SELECT f.factory_id, o.option_id, o.part_id, o.material_id, o.default_size_option_id, o.default_print_spec_id, COALESCE(o.default_unit, 'pcs'), 'JPY',
       COALESCE(o.default_unit_price, 0), CURRENT_DATE, 'ACTIVE', '部材既定単価から移行'
FROM platform_part_material_options o
JOIN platform_factories f ON f.factory_name = o.default_processor_name
WHERE o.default_processor_name IS NOT NULL
  AND o.default_processor_name <> ''
  AND o.default_unit_price IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM platform_supplier_prices p
    WHERE p.part_material_option_id = o.option_id
      AND p.supplier_id = f.factory_id
      AND p.status = 'ACTIVE'
  );

UPDATE platform_supplier_prices p
SET part_material_option_id = (
  SELECT MIN(o.option_id)
  FROM platform_part_material_options o
  WHERE o.part_id = p.part_id
    AND o.material_id = p.material_id
)
WHERE p.part_material_option_id IS NULL
  AND EXISTS (
    SELECT 1
    FROM platform_part_material_options o
    WHERE o.part_id = p.part_id
      AND o.material_id = p.material_id
  );

INSERT INTO platform_part_material_processors
  (option_id, processor_id, is_default, sort_order, status, remark)
SELECT DISTINCT p.part_material_option_id, p.supplier_id, FALSE, 20, 'ACTIVE', '仕入先単価から移行'
FROM platform_supplier_prices p
WHERE p.part_material_option_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM platform_part_material_processors x
    WHERE x.option_id = p.part_material_option_id AND x.processor_id = p.supplier_id
  );
