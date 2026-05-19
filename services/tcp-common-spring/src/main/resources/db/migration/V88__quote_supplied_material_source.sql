INSERT INTO quote_cost_grid_template_columns
  (template_sheet_id, column_key, column_ref, label, value_type, source_type, source_field, sort_order)
SELECT s.template_sheet_id,
       'suppliedMaterialFlag',
       'AS',
       '支給資材',
       'boolean',
       'manual',
       'suppliedMaterialFlag',
       450
FROM quote_cost_grid_template_sheets s
WHERE s.sheet_role = 'cost_quantity'
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_columns c
    WHERE c.template_sheet_id = s.template_sheet_id
      AND c.column_key = 'suppliedMaterialFlag'
  );

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type,
   default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT r.template_sheet_id,
       r.row_key,
       'suppliedMaterialFlag',
       CONCAT('AS', r.row_no),
       'input',
       'boolean',
       'false',
       NULL,
       TRUE,
       FALSE,
       (r.sort_order * 100) + 450
FROM quote_cost_grid_template_rows r
WHERE r.row_key <> 'summary'
  AND EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_columns c
    WHERE c.template_sheet_id = r.template_sheet_id
      AND c.column_key = 'suppliedMaterialFlag'
  )
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_cells existing
    WHERE existing.template_sheet_id = r.template_sheet_id
      AND UPPER(existing.cell_ref) = UPPER(CONCAT('AS', r.row_no))
  );

INSERT INTO quote_cost_grid_workbook_columns
  (workbook_sheet_id, column_key, column_ref, label, value_type, source_type, source_field, sort_order)
SELECT s.workbook_sheet_id,
       'suppliedMaterialFlag',
       'AS',
       '支給資材',
       'boolean',
       'manual',
       'suppliedMaterialFlag',
       450
FROM quote_cost_grid_workbook_sheets s
WHERE s.sheet_role = 'cost_quantity'
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_workbook_columns c
    WHERE c.workbook_sheet_id = s.workbook_sheet_id
      AND c.column_key = 'suppliedMaterialFlag'
  );

INSERT INTO quote_cost_grid_workbook_cells
  (workbook_sheet_id, row_key, column_key, cell_ref, cell_role, value_type,
   raw_value, formula_text, editable, sensitive_flag, sort_order)
SELECT r.workbook_sheet_id,
       r.row_key,
       'suppliedMaterialFlag',
       CONCAT('AS', r.row_no),
       'input',
       'boolean',
       'false',
       NULL,
       TRUE,
       FALSE,
       (r.sort_order * 100) + 450
FROM quote_cost_grid_workbook_rows r
WHERE r.row_key <> 'summary'
  AND EXISTS (
    SELECT 1
    FROM quote_cost_grid_workbook_columns c
    WHERE c.workbook_sheet_id = r.workbook_sheet_id
      AND c.column_key = 'suppliedMaterialFlag'
  )
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_workbook_cells existing
    WHERE existing.workbook_sheet_id = r.workbook_sheet_id
      AND UPPER(existing.cell_ref) = UPPER(CONCAT('AS', r.row_no))
  );

UPDATE quote_cost_grid_template_columns
SET source_type = 'manual',
    source_field = 'note'
WHERE column_key = 'AJ'
  AND EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_sheets s
    WHERE s.template_sheet_id = quote_cost_grid_template_columns.template_sheet_id
      AND s.sheet_role = 'cost_quantity'
  );

UPDATE quote_cost_grid_workbook_columns
SET source_type = 'manual',
    source_field = 'note'
WHERE column_key = 'AJ'
  AND EXISTS (
    SELECT 1
    FROM quote_cost_grid_workbook_sheets s
    WHERE s.workbook_sheet_id = quote_cost_grid_workbook_columns.workbook_sheet_id
      AND s.sheet_role = 'cost_quantity'
  );

CREATE TABLE IF NOT EXISTS production_package_quote_supplied_materials (
  production_package_quote_supplied_material_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  package_id BIGINT NOT NULL,
  source_grid_workbook_id BIGINT NOT NULL,
  source_grid_sheet_name VARCHAR(120) NOT NULL,
  source_row_key VARCHAR(80) NOT NULL,
  remark VARCHAR(1000) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_package_quote_supplied_source (
    package_id,
    source_grid_workbook_id,
    source_grid_sheet_name,
    source_row_key
  ),
  INDEX idx_package_quote_supplied_package (package_id)
);
