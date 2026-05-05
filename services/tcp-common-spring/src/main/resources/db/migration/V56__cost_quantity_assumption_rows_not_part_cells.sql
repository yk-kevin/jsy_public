-- The first cost quantity rows are calculation assumptions, not part/material
-- detail rows. Their labels live on the row records, not in the part column.
UPDATE quote_cost_grid_template_cells cell
SET cell.default_value = NULL,
    cell.formula_text = NULL
WHERE cell.row_key IN ('sales', 'pattern', 'perPattern', 'quantity')
  AND EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_columns col
    JOIN quote_cost_grid_template_sheets sheet
      ON sheet.template_sheet_id = col.template_sheet_id
    WHERE col.template_sheet_id = cell.template_sheet_id
      AND col.column_key = cell.column_key
      AND sheet.sheet_role = 'cost_quantity'
      AND col.source_type = 'part_material'
      AND col.source_field = 'partName'
  );

UPDATE quote_cost_grid_workbook_cells cell
SET cell.raw_value = NULL,
    cell.calculated_value = NULL,
    cell.formula_text = NULL,
    cell.error_message = NULL,
    cell.overridden = FALSE
WHERE cell.row_key IN ('sales', 'pattern', 'perPattern', 'quantity')
  AND EXISTS (
    SELECT 1
    FROM quote_cost_grid_workbook_columns col
    JOIN quote_cost_grid_workbook_sheets sheet
      ON sheet.workbook_sheet_id = col.workbook_sheet_id
    WHERE col.workbook_sheet_id = cell.workbook_sheet_id
      AND col.column_key = cell.column_key
      AND sheet.sheet_role = 'cost_quantity'
      AND col.source_type = 'part_material'
      AND col.source_field = 'partName'
  );
