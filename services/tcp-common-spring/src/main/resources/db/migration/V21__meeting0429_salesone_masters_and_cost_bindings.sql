CREATE TABLE IF NOT EXISTS platform_parts (
  part_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  part_code VARCHAR(64) NOT NULL UNIQUE,
  part_name VARCHAR(200) NOT NULL,
  parent_part_id BIGINT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  remark VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_platform_parts_parent (parent_part_id, sort_order)
);

CREATE TABLE IF NOT EXISTS platform_materials (
  material_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  material_code VARCHAR(64) NOT NULL UNIQUE,
  material_name VARCHAR(200) NOT NULL,
  material_category VARCHAR(120) NULL,
  parent_material_id BIGINT NULL,
  default_unit VARCHAR(40) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  remark VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_platform_materials_parent (parent_material_id, sort_order)
);

CREATE TABLE IF NOT EXISTS platform_processes (
  process_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  process_code VARCHAR(64) NOT NULL UNIQUE,
  process_name VARCHAR(200) NOT NULL,
  process_category VARCHAR(120) NULL,
  default_unit VARCHAR(40) NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  remark VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS platform_supplier_prices (
  supplier_price_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  supplier_id BIGINT NOT NULL,
  part_id BIGINT NULL,
  material_id BIGINT NULL,
  process_id BIGINT NULL,
  unit VARCHAR(40) NOT NULL DEFAULT 'pcs',
  currency VARCHAR(12) NOT NULL DEFAULT 'JPY',
  unit_price DECIMAL(14, 4) NOT NULL,
  valid_from DATE NULL,
  valid_to DATE NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  remark VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_supplier_prices_supplier (supplier_id, status),
  INDEX idx_supplier_prices_part (part_id, status),
  INDEX idx_supplier_prices_material (material_id, status),
  INDEX idx_supplier_prices_process (process_id, status)
);

ALTER TABLE quote_cost_sheet_rows ADD COLUMN part_id BIGINT NULL;
ALTER TABLE quote_cost_sheet_rows ADD COLUMN material_id BIGINT NULL;
ALTER TABLE quote_cost_sheet_rows ADD COLUMN process_id BIGINT NULL;
ALTER TABLE quote_cost_sheet_rows ADD COLUMN supplier_id BIGINT NULL;
ALTER TABLE quote_cost_sheet_rows ADD COLUMN supplier_price_id BIGINT NULL;

ALTER TABLE quote_cost_grid_workbook_cells ADD COLUMN part_id BIGINT NULL;
ALTER TABLE quote_cost_grid_workbook_cells ADD COLUMN material_id BIGINT NULL;
ALTER TABLE quote_cost_grid_workbook_cells ADD COLUMN process_id BIGINT NULL;
ALTER TABLE quote_cost_grid_workbook_cells ADD COLUMN supplier_id BIGINT NULL;
ALTER TABLE quote_cost_grid_workbook_cells ADD COLUMN supplier_price_id BIGINT NULL;

INSERT INTO platform_parts (part_code, part_name, sort_order, status)
SELECT 'PART-BODY', '本体', 10, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM platform_parts WHERE part_code = 'PART-BODY');

INSERT INTO platform_parts (part_code, part_name, sort_order, status)
SELECT 'PART-BACKING', '台紙', 20, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM platform_parts WHERE part_code = 'PART-BACKING');

INSERT INTO platform_parts (part_code, part_name, sort_order, status)
SELECT 'PART-OPP', 'OPP', 30, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM platform_parts WHERE part_code = 'PART-OPP');

INSERT INTO platform_materials (material_code, material_name, material_category, default_unit, sort_order, status)
SELECT 'MAT-ACRYLIC-3MM', '透明アクリル3mm厚', 'アクリル', '枚', 10, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM platform_materials WHERE material_code = 'MAT-ACRYLIC-3MM');

INSERT INTO platform_materials (material_code, material_name, material_category, default_unit, sort_order, status)
SELECT 'MAT-CARD-210G', 'カード210g/㎡', '紙', '枚', 20, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM platform_materials WHERE material_code = 'MAT-CARD-210G');

INSERT INTO platform_materials (material_code, material_name, material_category, default_unit, sort_order, status)
SELECT 'MAT-OPP-40', 'OPP #40 クリアヘッダー袋', '包装', '枚', 30, 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM platform_materials WHERE material_code = 'MAT-OPP-40');

INSERT INTO platform_processes (process_code, process_name, process_category, default_unit, status)
SELECT 'PROC-LASER', 'レーザーカット', '加工', 'pcs', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM platform_processes WHERE process_code = 'PROC-LASER');

INSERT INTO platform_processes (process_code, process_name, process_category, default_unit, status)
SELECT 'PROC-UV', 'UVインクジェット', '印刷', 'pcs', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM platform_processes WHERE process_code = 'PROC-UV');

INSERT INTO platform_processes (process_code, process_name, process_category, default_unit, status)
SELECT 'PROC-SET', 'セット加工', '加工', 'pcs', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM platform_processes WHERE process_code = 'PROC-SET');

INSERT INTO platform_supplier_prices
  (supplier_id, material_id, unit, currency, unit_price, valid_from, status, remark)
SELECT f.factory_id, m.material_id, '枚', 'JPY', 218.4000, CURRENT_DATE, 'ACTIVE', '0429 初期単価'
FROM platform_factories f
JOIN platform_materials m ON m.material_code = 'MAT-ACRYLIC-3MM'
WHERE f.factory_code = 'F001'
  AND NOT EXISTS (
    SELECT 1 FROM platform_supplier_prices p
    WHERE p.supplier_id = f.factory_id AND p.material_id = m.material_id
  );
