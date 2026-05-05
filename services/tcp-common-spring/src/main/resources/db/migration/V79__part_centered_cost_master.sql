ALTER TABLE platform_parts ADD COLUMN default_unit VARCHAR(40) NULL;
ALTER TABLE platform_parts ADD COLUMN default_order_qty_formula VARCHAR(500) NULL;
ALTER TABLE platform_parts ADD COLUMN default_unit_price DECIMAL(14, 4) NULL;

CREATE TABLE IF NOT EXISTS platform_part_materials (
  part_material_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  part_id BIGINT NOT NULL,
  material_id BIGINT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  remark VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_platform_part_material (part_id, material_id),
  INDEX idx_platform_part_material_part (part_id, status, sort_order),
  INDEX idx_platform_part_material_material (material_id, status)
);

CREATE TABLE IF NOT EXISTS platform_part_size_options (
  part_size_option_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  part_id BIGINT NOT NULL,
  size_option_id BIGINT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  remark VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_platform_part_size (part_id, size_option_id),
  INDEX idx_platform_part_size_part (part_id, status, sort_order)
);

CREATE TABLE IF NOT EXISTS platform_part_print_specs (
  part_print_spec_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  part_id BIGINT NOT NULL,
  print_spec_id BIGINT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  remark VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_platform_part_print (part_id, print_spec_id),
  INDEX idx_platform_part_print_part (part_id, status, sort_order)
);

CREATE TABLE IF NOT EXISTS platform_part_processes (
  part_process_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  part_id BIGINT NOT NULL,
  process_id BIGINT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  remark VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_platform_part_process (part_id, process_id),
  INDEX idx_platform_part_process_part (part_id, status, sort_order)
);

CREATE TABLE IF NOT EXISTS platform_part_factory_capabilities (
  part_factory_capability_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  part_id BIGINT NOT NULL,
  factory_id BIGINT NOT NULL,
  process_id BIGINT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  remark VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_platform_part_factory_process (part_id, factory_id, process_id),
  INDEX idx_platform_part_factory_part (part_id, status, sort_order),
  INDEX idx_platform_part_factory_factory (factory_id, status)
);

UPDATE platform_parts p
SET default_unit = (
      SELECT o.default_unit
      FROM platform_part_material_options o
      WHERE o.part_id = p.part_id AND o.default_unit IS NOT NULL
      ORDER BY o.option_id
      LIMIT 1
    ),
    default_order_qty_formula = (
      SELECT o.default_order_qty_formula
      FROM platform_part_material_options o
      WHERE o.part_id = p.part_id AND o.default_order_qty_formula IS NOT NULL
      ORDER BY o.option_id
      LIMIT 1
    ),
    default_unit_price = (
      SELECT o.default_unit_price
      FROM platform_part_material_options o
      WHERE o.part_id = p.part_id AND o.default_unit_price IS NOT NULL
      ORDER BY o.option_id
      LIMIT 1
    )
WHERE EXISTS (
  SELECT 1 FROM platform_part_material_options o WHERE o.part_id = p.part_id
);

INSERT INTO platform_part_materials (part_id, material_id, sort_order, status, remark)
SELECT o.part_id, o.material_id, o.option_id * 10, o.status, o.remark
FROM platform_part_material_options o
WHERE NOT EXISTS (
  SELECT 1
  FROM platform_part_materials existing
  WHERE existing.part_id = o.part_id AND existing.material_id = o.material_id
);

INSERT INTO platform_part_size_options (part_id, size_option_id, sort_order, status, remark)
SELECT o.part_id, x.size_option_id, x.sort_order, o.status, o.remark
FROM platform_part_material_options o
JOIN platform_part_material_size_options x ON x.option_id = o.option_id
WHERE NOT EXISTS (
  SELECT 1
  FROM platform_part_size_options existing
  WHERE existing.part_id = o.part_id AND existing.size_option_id = x.size_option_id
);

INSERT INTO platform_part_size_options (part_id, size_option_id, sort_order, status, remark)
SELECT o.part_id, o.default_size_option_id, 0, o.status, o.remark
FROM platform_part_material_options o
WHERE o.default_size_option_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM platform_part_size_options existing
    WHERE existing.part_id = o.part_id AND existing.size_option_id = o.default_size_option_id
  );

INSERT INTO platform_part_print_specs (part_id, print_spec_id, sort_order, status, remark)
SELECT o.part_id, x.print_spec_id, x.sort_order, o.status, o.remark
FROM platform_part_material_options o
JOIN platform_part_material_print_options x ON x.option_id = o.option_id
WHERE NOT EXISTS (
  SELECT 1
  FROM platform_part_print_specs existing
  WHERE existing.part_id = o.part_id AND existing.print_spec_id = x.print_spec_id
);

INSERT INTO platform_part_print_specs (part_id, print_spec_id, sort_order, status, remark)
SELECT o.part_id, o.default_print_spec_id, 0, o.status, o.remark
FROM platform_part_material_options o
WHERE o.default_print_spec_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM platform_part_print_specs existing
    WHERE existing.part_id = o.part_id AND existing.print_spec_id = o.default_print_spec_id
  );

INSERT INTO platform_part_processes (part_id, process_id, sort_order, status, remark)
SELECT o.part_id, x.process_id, x.sort_order, o.status, o.remark
FROM platform_part_material_options o
JOIN platform_part_material_process_options x ON x.option_id = o.option_id
WHERE NOT EXISTS (
  SELECT 1
  FROM platform_part_processes existing
  WHERE existing.part_id = o.part_id AND existing.process_id = x.process_id
);

INSERT INTO platform_part_factory_capabilities (part_id, factory_id, process_id, sort_order, status, remark)
SELECT o.part_id, x.processor_id, NULL, x.sort_order, x.status, x.remark
FROM platform_part_material_options o
JOIN platform_part_material_processors x ON x.option_id = o.option_id
WHERE NOT EXISTS (
  SELECT 1
  FROM platform_part_factory_capabilities existing
  WHERE existing.part_id = o.part_id
    AND existing.factory_id = x.processor_id
    AND existing.process_id IS NULL
);
