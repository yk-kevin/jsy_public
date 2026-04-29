CREATE TABLE IF NOT EXISTS platform_size_options (
  size_option_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  size_code VARCHAR(64) NOT NULL UNIQUE,
  size_text VARCHAR(120) NOT NULL,
  vertical_mm DECIMAL(10, 2) NULL,
  horizontal_mm DECIMAL(10, 2) NULL,
  height_mm DECIMAL(10, 2) NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  remark VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_platform_size_options_status (status, size_text)
);

CREATE TABLE IF NOT EXISTS platform_print_specs (
  print_spec_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  print_spec_code VARCHAR(64) NOT NULL UNIQUE,
  print_spec_text VARCHAR(200) NOT NULL,
  front_color VARCHAR(120) NULL,
  back_color VARCHAR(120) NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  remark VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_platform_print_specs_status (status, print_spec_text)
);

CREATE TABLE IF NOT EXISTS platform_part_material_options (
  option_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  option_code VARCHAR(64) NOT NULL UNIQUE,
  part_id BIGINT NOT NULL,
  material_id BIGINT NOT NULL,
  default_size_option_id BIGINT NULL,
  default_print_spec_id BIGINT NULL,
  default_processor_name VARCHAR(200) NULL,
  default_unit VARCHAR(40) NULL,
  requires_size BOOLEAN NOT NULL DEFAULT TRUE,
  requires_print BOOLEAN NOT NULL DEFAULT FALSE,
  requires_process BOOLEAN NOT NULL DEFAULT FALSE,
  default_order_qty_formula VARCHAR(500) NULL,
  default_unit_price DECIMAL(14, 4) NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  remark VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_part_material_option_pair (part_id, material_id),
  INDEX idx_part_material_options_part (part_id, status),
  INDEX idx_part_material_options_material (material_id, status)
);

CREATE TABLE IF NOT EXISTS platform_part_material_size_options (
  option_id BIGINT NOT NULL,
  size_option_id BIGINT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  PRIMARY KEY (option_id, size_option_id),
  INDEX idx_part_material_size_size (size_option_id)
);

CREATE TABLE IF NOT EXISTS platform_part_material_print_options (
  option_id BIGINT NOT NULL,
  print_spec_id BIGINT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  PRIMARY KEY (option_id, print_spec_id),
  INDEX idx_part_material_print_print (print_spec_id)
);

CREATE TABLE IF NOT EXISTS platform_part_material_process_options (
  option_id BIGINT NOT NULL,
  process_id BIGINT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  PRIMARY KEY (option_id, process_id),
  INDEX idx_part_material_process_process (process_id)
);

ALTER TABLE quote_cost_grid_template_rows ADD COLUMN part_material_option_id BIGINT NULL;
ALTER TABLE quote_cost_grid_template_rows ADD COLUMN default_size_option_id BIGINT NULL;
ALTER TABLE quote_cost_grid_template_rows ADD COLUMN default_print_spec_id BIGINT NULL;
ALTER TABLE quote_cost_grid_template_rows ADD COLUMN default_processor_name VARCHAR(200) NULL;
ALTER TABLE quote_cost_grid_template_rows ADD COLUMN order_qty_formula VARCHAR(500) NULL;
ALTER TABLE quote_cost_grid_template_rows ADD COLUMN default_unit_price DECIMAL(14, 4) NULL;

INSERT INTO platform_processes (process_code, process_name, process_category, default_unit, status, remark)
SELECT 'PROC-TOME', 'トメ付き', '加工', 'pcs', 'ACTIVE', 'アクリルスタンド本体加工'
WHERE NOT EXISTS (SELECT 1 FROM platform_processes WHERE process_code = 'PROC-TOME');

INSERT INTO platform_size_options
  (size_code, size_text, vertical_mm, horizontal_mm, height_mm, status, remark)
SELECT 'SIZE-200X120', '200×120', 200, 120, NULL, 'ACTIVE', '原価計算書 5400 シート初期サイズ'
WHERE NOT EXISTS (SELECT 1 FROM platform_size_options WHERE size_code = 'SIZE-200X120');

INSERT INTO platform_size_options
  (size_code, size_text, vertical_mm, horizontal_mm, height_mm, status, remark)
SELECT 'SIZE-60X60', '60×60', 60, 60, NULL, 'ACTIVE', '原価計算書 5400 シート初期サイズ'
WHERE NOT EXISTS (SELECT 1 FROM platform_size_options WHERE size_code = 'SIZE-60X60');

INSERT INTO platform_size_options
  (size_code, size_text, vertical_mm, horizontal_mm, height_mm, status, remark)
SELECT 'SIZE-65X65', '65×65', 65, 65, NULL, 'ACTIVE', '原価計算書 5400 シート初期サイズ'
WHERE NOT EXISTS (SELECT 1 FROM platform_size_options WHERE size_code = 'SIZE-65X65');

INSERT INTO platform_size_options
  (size_code, size_text, vertical_mm, horizontal_mm, height_mm, status, remark)
SELECT 'SIZE-250X125', '250×125', 250, 125, NULL, 'ACTIVE', '原価計算書 5400 シート初期サイズ'
WHERE NOT EXISTS (SELECT 1 FROM platform_size_options WHERE size_code = 'SIZE-250X125');

INSERT INTO platform_print_specs
  (print_spec_code, print_spec_text, front_color, back_color, status, remark)
SELECT 'PRINT-UV4C-WHITE-0C', 'UVインクジェット4C＋白 / 0C', 'UVインクジェット4C＋白', '0C', 'ACTIVE', '本体用印刷色'
WHERE NOT EXISTS (SELECT 1 FROM platform_print_specs WHERE print_spec_code = 'PRINT-UV4C-WHITE-0C');

INSERT INTO platform_print_specs
  (print_spec_code, print_spec_text, front_color, back_color, status, remark)
SELECT 'PRINT-SUMI1C-0C', 'スミ1C / 0C', 'スミ1C', '0C', 'ACTIVE', '紙部材用印刷色'
WHERE NOT EXISTS (SELECT 1 FROM platform_print_specs WHERE print_spec_code = 'PRINT-SUMI1C-0C');

INSERT INTO platform_part_material_options
  (option_code, part_id, material_id, default_size_option_id, default_print_spec_id,
   default_processor_name, default_unit, requires_size, requires_print, requires_process,
   default_order_qty_formula, default_unit_price, status, remark)
SELECT 'PMO-BODY-ACRYLIC3MM', p.part_id, m.material_id, s.size_option_id, pr.print_spec_id,
       '印西', '枚', TRUE, TRUE, TRUE, '=L10+(L8*20)', 228.4800, 'ACTIVE',
       '本体 + 透明アクリル3mm厚'
FROM platform_parts p
JOIN platform_materials m ON m.material_code = 'MAT-ACRYLIC-3MM'
JOIN platform_size_options s ON s.size_code = 'SIZE-200X120'
JOIN platform_print_specs pr ON pr.print_spec_code = 'PRINT-UV4C-WHITE-0C'
WHERE p.part_code = 'PART-BODY'
  AND NOT EXISTS (SELECT 1 FROM platform_part_material_options WHERE option_code = 'PMO-BODY-ACRYLIC3MM');

INSERT INTO platform_part_material_options
  (option_code, part_id, material_id, default_size_option_id, default_print_spec_id,
   default_processor_name, default_unit, requires_size, requires_print, requires_process,
   default_order_qty_formula, default_unit_price, status, remark)
SELECT 'PMO-BACKING-CARD210', p.part_id, m.material_id, s.size_option_id, pr.print_spec_id,
       '資料', '枚', TRUE, TRUE, TRUE, '=L10+(L8*50)', 10.0000, 'ACTIVE',
       '台紙 + カード210g/㎡'
FROM platform_parts p
JOIN platform_materials m ON m.material_code = 'MAT-CARD-210G'
JOIN platform_size_options s ON s.size_code = 'SIZE-60X60'
JOIN platform_print_specs pr ON pr.print_spec_code = 'PRINT-SUMI1C-0C'
WHERE p.part_code = 'PART-BACKING'
  AND NOT EXISTS (SELECT 1 FROM platform_part_material_options WHERE option_code = 'PMO-BACKING-CARD210');

INSERT INTO platform_part_material_options
  (option_code, part_id, material_id, default_size_option_id, default_print_spec_id,
   default_processor_name, default_unit, requires_size, requires_print, requires_process,
   default_order_qty_formula, default_unit_price, status, remark)
SELECT 'PMO-INSTRUCTION-COPY-PAPER', p.part_id, m.material_id, s.size_option_id, pr.print_spec_id,
       '資料', '枚', TRUE, TRUE, TRUE, '=L10+500', 3.0000, 'ACTIVE',
       '取説 + コピー用紙'
FROM platform_parts p
JOIN platform_materials m ON m.material_code = 'MAT-COPY-PAPER'
JOIN platform_size_options s ON s.size_code = 'SIZE-65X65'
JOIN platform_print_specs pr ON pr.print_spec_code = 'PRINT-SUMI1C-0C'
WHERE p.part_code = 'PART-INSTRUCTION'
  AND NOT EXISTS (SELECT 1 FROM platform_part_material_options WHERE option_code = 'PMO-INSTRUCTION-COPY-PAPER');

INSERT INTO platform_part_material_options
  (option_code, part_id, material_id, default_size_option_id, default_print_spec_id,
   default_processor_name, default_unit, requires_size, requires_print, requires_process,
   default_order_qty_formula, default_unit_price, status, remark)
SELECT 'PMO-OPP-CH17', p.part_id, m.material_id, s.size_option_id, NULL,
       '城北商会', '枚', TRUE, FALSE, FALSE, '=L10+500', 6.2000, 'ACTIVE',
       'OPP + OPP #40 クリアヘッダー袋 CH-17'
FROM platform_parts p
JOIN platform_materials m ON m.material_code = 'MAT-OPP-40'
JOIN platform_size_options s ON s.size_code = 'SIZE-250X125'
WHERE p.part_code = 'PART-OPP'
  AND NOT EXISTS (SELECT 1 FROM platform_part_material_options WHERE option_code = 'PMO-OPP-CH17');

INSERT INTO platform_part_material_size_options (option_id, size_option_id, is_default, sort_order)
SELECT o.option_id, s.size_option_id, TRUE, 10
FROM platform_part_material_options o
JOIN platform_size_options s ON s.size_option_id = o.default_size_option_id
WHERE o.option_code IN ('PMO-BODY-ACRYLIC3MM', 'PMO-BACKING-CARD210', 'PMO-INSTRUCTION-COPY-PAPER', 'PMO-OPP-CH17')
  AND NOT EXISTS (
    SELECT 1 FROM platform_part_material_size_options x
    WHERE x.option_id = o.option_id AND x.size_option_id = s.size_option_id
  );

INSERT INTO platform_part_material_print_options (option_id, print_spec_id, is_default, sort_order)
SELECT o.option_id, pr.print_spec_id, TRUE, 10
FROM platform_part_material_options o
JOIN platform_print_specs pr ON pr.print_spec_id = o.default_print_spec_id
WHERE o.option_code IN ('PMO-BODY-ACRYLIC3MM', 'PMO-BACKING-CARD210', 'PMO-INSTRUCTION-COPY-PAPER')
  AND NOT EXISTS (
    SELECT 1 FROM platform_part_material_print_options x
    WHERE x.option_id = o.option_id AND x.print_spec_id = pr.print_spec_id
  );

INSERT INTO platform_part_material_process_options (option_id, process_id, is_default, sort_order)
SELECT o.option_id, proc.process_id, TRUE, 10
FROM platform_part_material_options o
JOIN platform_processes proc ON proc.process_code = 'PROC-LASER'
WHERE o.option_code = 'PMO-BODY-ACRYLIC3MM'
  AND NOT EXISTS (
    SELECT 1 FROM platform_part_material_process_options x
    WHERE x.option_id = o.option_id AND x.process_id = proc.process_id
  );

INSERT INTO platform_part_material_process_options (option_id, process_id, is_default, sort_order)
SELECT o.option_id, proc.process_id, TRUE, 20
FROM platform_part_material_options o
JOIN platform_processes proc ON proc.process_code = 'PROC-TOME'
WHERE o.option_code = 'PMO-BODY-ACRYLIC3MM'
  AND NOT EXISTS (
    SELECT 1 FROM platform_part_material_process_options x
    WHERE x.option_id = o.option_id AND x.process_id = proc.process_id
  );

INSERT INTO platform_part_material_process_options (option_id, process_id, is_default, sort_order)
SELECT o.option_id, proc.process_id, TRUE, 10
FROM platform_part_material_options o
JOIN platform_processes proc ON proc.process_code = 'PROC-CUTTING'
WHERE o.option_code IN ('PMO-BACKING-CARD210', 'PMO-INSTRUCTION-COPY-PAPER')
  AND NOT EXISTS (
    SELECT 1 FROM platform_part_material_process_options x
    WHERE x.option_id = o.option_id AND x.process_id = proc.process_id
  );

INSERT INTO platform_part_material_process_options (option_id, process_id, is_default, sort_order)
SELECT o.option_id, proc.process_id, TRUE, 20
FROM platform_part_material_options o
JOIN platform_processes proc ON proc.process_code = 'PROC-BACK-SLIT'
WHERE o.option_code = 'PMO-BACKING-CARD210'
  AND NOT EXISTS (
    SELECT 1 FROM platform_part_material_process_options x
    WHERE x.option_id = o.option_id AND x.process_id = proc.process_id
  );

UPDATE quote_cost_grid_template_rows
SET part_material_option_id = (SELECT option_id FROM platform_part_material_options WHERE option_code = 'PMO-BODY-ACRYLIC3MM'),
    default_size_option_id = (SELECT default_size_option_id FROM platform_part_material_options WHERE option_code = 'PMO-BODY-ACRYLIC3MM'),
    default_print_spec_id = (SELECT default_print_spec_id FROM platform_part_material_options WHERE option_code = 'PMO-BODY-ACRYLIC3MM'),
    default_processor_name = (SELECT default_processor_name FROM platform_part_material_options WHERE option_code = 'PMO-BODY-ACRYLIC3MM'),
    order_qty_formula = (SELECT default_order_qty_formula FROM platform_part_material_options WHERE option_code = 'PMO-BODY-ACRYLIC3MM'),
    default_unit_price = (SELECT default_unit_price FROM platform_part_material_options WHERE option_code = 'PMO-BODY-ACRYLIC3MM')
WHERE row_key = 'body'
  AND template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'cost_quantity' AND sheet_name = '数量テンプレート'
  );

UPDATE quote_cost_grid_template_rows
SET part_material_option_id = (SELECT option_id FROM platform_part_material_options WHERE option_code = 'PMO-BACKING-CARD210'),
    default_size_option_id = (SELECT default_size_option_id FROM platform_part_material_options WHERE option_code = 'PMO-BACKING-CARD210'),
    default_print_spec_id = (SELECT default_print_spec_id FROM platform_part_material_options WHERE option_code = 'PMO-BACKING-CARD210'),
    default_processor_name = (SELECT default_processor_name FROM platform_part_material_options WHERE option_code = 'PMO-BACKING-CARD210'),
    order_qty_formula = (SELECT default_order_qty_formula FROM platform_part_material_options WHERE option_code = 'PMO-BACKING-CARD210'),
    default_unit_price = (SELECT default_unit_price FROM platform_part_material_options WHERE option_code = 'PMO-BACKING-CARD210')
WHERE row_key = 'backingPaper'
  AND template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'cost_quantity' AND sheet_name = '数量テンプレート'
  );

UPDATE quote_cost_grid_template_rows
SET part_material_option_id = (SELECT option_id FROM platform_part_material_options WHERE option_code = 'PMO-INSTRUCTION-COPY-PAPER'),
    default_size_option_id = (SELECT default_size_option_id FROM platform_part_material_options WHERE option_code = 'PMO-INSTRUCTION-COPY-PAPER'),
    default_print_spec_id = (SELECT default_print_spec_id FROM platform_part_material_options WHERE option_code = 'PMO-INSTRUCTION-COPY-PAPER'),
    default_processor_name = (SELECT default_processor_name FROM platform_part_material_options WHERE option_code = 'PMO-INSTRUCTION-COPY-PAPER'),
    order_qty_formula = (SELECT default_order_qty_formula FROM platform_part_material_options WHERE option_code = 'PMO-INSTRUCTION-COPY-PAPER'),
    default_unit_price = (SELECT default_unit_price FROM platform_part_material_options WHERE option_code = 'PMO-INSTRUCTION-COPY-PAPER')
WHERE row_key = 'instruction'
  AND template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'cost_quantity' AND sheet_name = '数量テンプレート'
  );

UPDATE quote_cost_grid_template_rows
SET part_material_option_id = (SELECT option_id FROM platform_part_material_options WHERE option_code = 'PMO-OPP-CH17'),
    default_size_option_id = (SELECT default_size_option_id FROM platform_part_material_options WHERE option_code = 'PMO-OPP-CH17'),
    default_print_spec_id = (SELECT default_print_spec_id FROM platform_part_material_options WHERE option_code = 'PMO-OPP-CH17'),
    default_processor_name = (SELECT default_processor_name FROM platform_part_material_options WHERE option_code = 'PMO-OPP-CH17'),
    order_qty_formula = (SELECT default_order_qty_formula FROM platform_part_material_options WHERE option_code = 'PMO-OPP-CH17'),
    default_unit_price = (SELECT default_unit_price FROM platform_part_material_options WHERE option_code = 'PMO-OPP-CH17')
WHERE row_key = 'opp'
  AND template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1 AND sheet_role = 'cost_quantity' AND sheet_name = '数量テンプレート'
  );
