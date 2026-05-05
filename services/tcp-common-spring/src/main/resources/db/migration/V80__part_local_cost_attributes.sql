ALTER TABLE platform_part_materials
  ADD COLUMN material_name VARCHAR(200) NULL;

ALTER TABLE platform_part_materials
  ADD COLUMN material_spec VARCHAR(500) NULL;

ALTER TABLE platform_part_materials
  ADD COLUMN unit VARCHAR(40) NULL;

ALTER TABLE platform_part_materials
  ADD COLUMN unit_price DECIMAL(14, 4) NULL;

UPDATE platform_part_materials
SET material_name = (
      SELECT m.material_name
      FROM platform_materials m
      WHERE m.material_id = platform_part_materials.material_id
      LIMIT 1
    ),
    material_spec = (
      SELECT m.material_category
      FROM platform_materials m
      WHERE m.material_id = platform_part_materials.material_id
      LIMIT 1
    ),
    unit = (
      SELECT m.default_unit
      FROM platform_materials m
      WHERE m.material_id = platform_part_materials.material_id
      LIMIT 1
    )
WHERE material_name IS NULL
  AND material_id IS NOT NULL;

ALTER TABLE platform_part_materials
  MODIFY material_id BIGINT NULL;

ALTER TABLE platform_part_materials
  MODIFY material_name VARCHAR(200) NOT NULL;

ALTER TABLE platform_part_size_options
  ADD COLUMN size_text VARCHAR(200) NULL;

ALTER TABLE platform_part_size_options
  ADD COLUMN vertical_mm DECIMAL(10, 2) NULL;

ALTER TABLE platform_part_size_options
  ADD COLUMN horizontal_mm DECIMAL(10, 2) NULL;

ALTER TABLE platform_part_size_options
  ADD COLUMN height_mm DECIMAL(10, 2) NULL;

ALTER TABLE platform_part_size_options
  ADD COLUMN unit VARCHAR(40) NULL;

UPDATE platform_part_size_options
SET size_text = (
      SELECT s.size_text
      FROM platform_size_options s
      WHERE s.size_option_id = platform_part_size_options.size_option_id
      LIMIT 1
    ),
    vertical_mm = (
      SELECT s.vertical_mm
      FROM platform_size_options s
      WHERE s.size_option_id = platform_part_size_options.size_option_id
      LIMIT 1
    ),
    horizontal_mm = (
      SELECT s.horizontal_mm
      FROM platform_size_options s
      WHERE s.size_option_id = platform_part_size_options.size_option_id
      LIMIT 1
    ),
    height_mm = (
      SELECT s.height_mm
      FROM platform_size_options s
      WHERE s.size_option_id = platform_part_size_options.size_option_id
      LIMIT 1
    ),
    unit = 'mm'
WHERE size_text IS NULL
  AND size_option_id IS NOT NULL;

ALTER TABLE platform_part_size_options
  MODIFY size_option_id BIGINT NULL;

ALTER TABLE platform_part_size_options
  MODIFY size_text VARCHAR(200) NOT NULL;

ALTER TABLE platform_part_print_specs
  ADD COLUMN print_spec_text VARCHAR(200) NULL;

ALTER TABLE platform_part_print_specs
  ADD COLUMN front_color VARCHAR(120) NULL;

ALTER TABLE platform_part_print_specs
  ADD COLUMN back_color VARCHAR(120) NULL;

UPDATE platform_part_print_specs
SET print_spec_text = (
      SELECT p.print_spec_text
      FROM platform_print_specs p
      WHERE p.print_spec_id = platform_part_print_specs.print_spec_id
      LIMIT 1
    ),
    front_color = (
      SELECT p.front_color
      FROM platform_print_specs p
      WHERE p.print_spec_id = platform_part_print_specs.print_spec_id
      LIMIT 1
    ),
    back_color = (
      SELECT p.back_color
      FROM platform_print_specs p
      WHERE p.print_spec_id = platform_part_print_specs.print_spec_id
      LIMIT 1
    )
WHERE print_spec_text IS NULL
  AND print_spec_id IS NOT NULL;

ALTER TABLE platform_part_print_specs
  MODIFY print_spec_id BIGINT NULL;

ALTER TABLE platform_part_print_specs
  MODIFY print_spec_text VARCHAR(200) NOT NULL;

ALTER TABLE platform_part_processes
  ADD COLUMN process_name VARCHAR(200) NULL;

ALTER TABLE platform_part_processes
  ADD COLUMN process_category VARCHAR(120) NULL;

ALTER TABLE platform_part_processes
  ADD COLUMN unit VARCHAR(40) NULL;

ALTER TABLE platform_part_processes
  ADD COLUMN unit_price DECIMAL(14, 4) NULL;

UPDATE platform_part_processes
SET process_name = (
      SELECT p.process_name
      FROM platform_processes p
      WHERE p.process_id = platform_part_processes.process_id
      LIMIT 1
    ),
    process_category = (
      SELECT p.process_category
      FROM platform_processes p
      WHERE p.process_id = platform_part_processes.process_id
      LIMIT 1
    ),
    unit = (
      SELECT p.default_unit
      FROM platform_processes p
      WHERE p.process_id = platform_part_processes.process_id
      LIMIT 1
    )
WHERE process_name IS NULL
  AND process_id IS NOT NULL;

ALTER TABLE platform_part_processes
  MODIFY process_id BIGINT NULL;

ALTER TABLE platform_part_processes
  MODIFY process_name VARCHAR(200) NOT NULL;

ALTER TABLE platform_part_factory_capabilities
  ADD COLUMN process_name VARCHAR(200) NULL;

UPDATE platform_part_factory_capabilities
SET process_name = (
      SELECT p.process_name
      FROM platform_processes p
      WHERE p.process_id = platform_part_factory_capabilities.process_id
      LIMIT 1
    )
WHERE process_name IS NULL
  AND process_id IS NOT NULL;
