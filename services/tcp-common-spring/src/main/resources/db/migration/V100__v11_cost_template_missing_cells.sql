-- V11 acceptance fix: templates cloned from the legacy acrylic workbook can have
-- columns without corresponding row cells. The UI cannot edit a column/row
-- intersection unless the structured cell exists, so fill the missing cells
-- for the cost quantity columns that are still displayed.

INSERT INTO quote_cost_grid_template_cells
  (template_sheet_id, row_key, column_key, cell_ref, cell_role, value_type,
   default_value, formula_text, editable, sensitive_flag, sort_order)
SELECT
  sheet.template_sheet_id,
  row_data.row_key,
  column_data.column_key,
  CONCAT(column_data.column_ref, row_data.row_no),
  CASE
    WHEN column_data.column_key = 'AA' AND row_data.row_key = 'summary' THEN 'formula'
    ELSE 'input'
  END,
  column_data.value_type,
  NULL,
  CASE
    WHEN column_data.column_key = 'AA' AND row_data.row_key = 'summary' THEN CONCAT('=AJ', row_data.row_no, '/__QUANTITY__')
    ELSE NULL
  END,
  CASE
    WHEN column_data.column_key = 'AA' AND row_data.row_key = 'summary' THEN FALSE
    ELSE TRUE
  END,
  TRUE,
  row_data.sort_order * 1000 + column_data.sort_order
FROM quote_cost_grid_template_sheets sheet
JOIN quote_cost_grid_template_rows row_data ON row_data.template_sheet_id = sheet.template_sheet_id
JOIN quote_cost_grid_template_columns column_data ON column_data.template_sheet_id = sheet.template_sheet_id
WHERE sheet.sheet_role = 'cost_quantity'
  AND column_data.column_key IN ('L', 'AA')
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_cells existing
    WHERE existing.template_sheet_id = sheet.template_sheet_id
      AND UPPER(existing.cell_ref) = UPPER(CONCAT(column_data.column_ref, row_data.row_no))
  );

INSERT INTO quote_cost_grid_workbook_cells
  (workbook_sheet_id, row_key, column_key, cell_ref, cell_role, value_type,
   raw_value, formula_text, calculated_value, error_message, editable, sensitive_flag,
   overridden, sort_order)
SELECT
  sheet.workbook_sheet_id,
  row_data.row_key,
  column_data.column_key,
  CONCAT(column_data.column_ref, row_data.row_no),
  CASE
    WHEN column_data.column_key = 'AA' AND row_data.row_key = 'summary' THEN 'formula'
    ELSE 'input'
  END,
  column_data.value_type,
  NULL,
  CASE
    WHEN column_data.column_key = 'AA' AND row_data.row_key = 'summary' THEN CONCAT('=AJ', row_data.row_no, '/', sheet.sheet_name)
    ELSE NULL
  END,
  NULL,
  NULL,
  CASE
    WHEN column_data.column_key = 'AA' AND row_data.row_key = 'summary' THEN FALSE
    ELSE TRUE
  END,
  TRUE,
  FALSE,
  row_data.sort_order * 1000 + column_data.sort_order
FROM quote_cost_grid_workbook_sheets sheet
JOIN quote_cost_grid_workbook_rows row_data ON row_data.workbook_sheet_id = sheet.workbook_sheet_id
JOIN quote_cost_grid_workbook_columns column_data ON column_data.workbook_sheet_id = sheet.workbook_sheet_id
WHERE sheet.sheet_role = 'cost_quantity'
  AND column_data.column_key IN ('L', 'AA')
  AND NOT EXISTS (
    SELECT 1
    FROM quote_cost_grid_workbook_cells existing
    WHERE existing.workbook_sheet_id = sheet.workbook_sheet_id
      AND UPPER(existing.cell_ref) = UPPER(CONCAT(column_data.column_ref, row_data.row_no))
  );
