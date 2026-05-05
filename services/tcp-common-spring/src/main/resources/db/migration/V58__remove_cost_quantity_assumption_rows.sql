-- Remove legacy cost quantity assumption rows from templates and workbooks.
-- Quantity now comes from the cost quantity sheet name, not L8/L9/L10 cells.

UPDATE quote_cost_grid_template_cells cell
SET cell.formula_text = CASE
    WHEN cell.row_key = 'body' AND cell.column_key = 'AC' THEN '=__QUANTITY__'
    WHEN cell.row_key = 'backingPaper' AND cell.column_key = 'AC' THEN '=__QUANTITY__'
    WHEN cell.row_key = 'instruction' AND cell.column_key = 'AC' THEN '=__QUANTITY__+500'
    WHEN cell.row_key = 'opp' AND cell.column_key = 'AC' THEN '=__QUANTITY__+500'
    WHEN cell.row_key = 'domesticFreight' AND cell.column_key = 'AC' THEN '=__QUANTITY__/100'
    WHEN cell.row_key = 'summary' AND cell.column_key = 'AA' THEN '=AJ43/__QUANTITY__'
    ELSE cell.formula_text
  END
WHERE (
    (cell.row_key IN ('body', 'backingPaper', 'instruction', 'opp', 'domesticFreight') AND cell.column_key = 'AC')
    OR (cell.row_key = 'summary' AND cell.column_key = 'AA')
  )
  AND EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_sheets sheet
    WHERE sheet.template_sheet_id = cell.template_sheet_id
      AND sheet.sheet_role = 'cost_quantity'
  );

UPDATE quote_cost_grid_workbook_cells cell
SET cell.formula_text = CASE
    WHEN cell.row_key = 'body' AND cell.column_key = 'AC' THEN CONCAT('=', (SELECT sheet.sheet_name FROM quote_cost_grid_workbook_sheets sheet WHERE sheet.workbook_sheet_id = cell.workbook_sheet_id))
    WHEN cell.row_key = 'backingPaper' AND cell.column_key = 'AC' THEN CONCAT('=', (SELECT sheet.sheet_name FROM quote_cost_grid_workbook_sheets sheet WHERE sheet.workbook_sheet_id = cell.workbook_sheet_id))
    WHEN cell.row_key = 'instruction' AND cell.column_key = 'AC' THEN CONCAT('=', (SELECT sheet.sheet_name FROM quote_cost_grid_workbook_sheets sheet WHERE sheet.workbook_sheet_id = cell.workbook_sheet_id), '+500')
    WHEN cell.row_key = 'opp' AND cell.column_key = 'AC' THEN CONCAT('=', (SELECT sheet.sheet_name FROM quote_cost_grid_workbook_sheets sheet WHERE sheet.workbook_sheet_id = cell.workbook_sheet_id), '+500')
    WHEN cell.row_key = 'domesticFreight' AND cell.column_key = 'AC' THEN CONCAT('=', (SELECT sheet.sheet_name FROM quote_cost_grid_workbook_sheets sheet WHERE sheet.workbook_sheet_id = cell.workbook_sheet_id), '/100')
    WHEN cell.row_key = 'summary' AND cell.column_key = 'AA' THEN CONCAT('=AJ43/', (SELECT sheet.sheet_name FROM quote_cost_grid_workbook_sheets sheet WHERE sheet.workbook_sheet_id = cell.workbook_sheet_id))
    ELSE cell.formula_text
  END,
  cell.calculated_value = NULL,
  cell.error_message = NULL,
  cell.overridden = FALSE
WHERE (
    (cell.row_key IN ('body', 'backingPaper', 'instruction', 'opp', 'domesticFreight') AND cell.column_key = 'AC')
    OR (cell.row_key = 'summary' AND cell.column_key = 'AA')
  )
  AND EXISTS (
    SELECT 1
    FROM quote_cost_grid_workbook_sheets sheet
    WHERE sheet.workbook_sheet_id = cell.workbook_sheet_id
      AND sheet.sheet_role = 'cost_quantity'
      AND sheet.sheet_name REGEXP '^[0-9]+$'
  );

UPDATE quote_cost_grid_template_rows row_data
SET row_data.order_qty_formula = CASE
    WHEN row_data.row_key IN ('body', 'backingPaper') THEN '=__QUANTITY__'
    WHEN row_data.row_key IN ('instruction', 'opp') THEN '=__QUANTITY__+500'
    WHEN row_data.row_key = 'domesticFreight' THEN '=__QUANTITY__/100'
    ELSE row_data.order_qty_formula
  END
WHERE row_data.row_key IN ('body', 'backingPaper', 'instruction', 'opp', 'domesticFreight')
  AND EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_sheets sheet
    WHERE sheet.template_sheet_id = row_data.template_sheet_id
      AND sheet.sheet_role = 'cost_quantity'
  );

UPDATE platform_part_material_options
SET default_order_qty_formula = CASE
    WHEN default_order_qty_formula = '=L10+(L8*20)' THEN '=__QUANTITY__'
    WHEN default_order_qty_formula = '=L10+(L8*50)' THEN '=__QUANTITY__'
    WHEN default_order_qty_formula = '=L10+500' THEN '=__QUANTITY__+500'
    WHEN default_order_qty_formula = '=L10/100' THEN '=__QUANTITY__/100'
    ELSE default_order_qty_formula
  END
WHERE default_order_qty_formula IN ('=L10+(L8*20)', '=L10+(L8*50)', '=L10+500', '=L10/100');

DELETE FROM quote_cost_grid_template_cells
WHERE row_key IN ('sales', 'pattern', 'perPattern', 'quantity')
  AND EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_sheets sheet
    WHERE sheet.template_sheet_id = quote_cost_grid_template_cells.template_sheet_id
      AND sheet.sheet_role = 'cost_quantity'
  );

DELETE FROM quote_cost_grid_template_rows
WHERE row_key IN ('sales', 'pattern', 'perPattern', 'quantity')
  AND EXISTS (
    SELECT 1
    FROM quote_cost_grid_template_sheets sheet
    WHERE sheet.template_sheet_id = quote_cost_grid_template_rows.template_sheet_id
      AND sheet.sheet_role = 'cost_quantity'
  );

DELETE FROM quote_cost_grid_workbook_cells
WHERE row_key IN ('sales', 'pattern', 'perPattern', 'quantity')
  AND EXISTS (
    SELECT 1
    FROM quote_cost_grid_workbook_sheets sheet
    WHERE sheet.workbook_sheet_id = quote_cost_grid_workbook_cells.workbook_sheet_id
      AND sheet.sheet_role = 'cost_quantity'
  );

DELETE FROM quote_cost_grid_workbook_rows
WHERE row_key IN ('sales', 'pattern', 'perPattern', 'quantity')
  AND EXISTS (
    SELECT 1
    FROM quote_cost_grid_workbook_sheets sheet
    WHERE sheet.workbook_sheet_id = quote_cost_grid_workbook_rows.workbook_sheet_id
      AND sheet.sheet_role = 'cost_quantity'
  );

DELETE FROM quote_cost_grid_template_output_mappings
WHERE source_cell_ref IN ('L1', 'L8', 'L9', 'L10', 'Y1', 'AH1');

UPDATE quote_document_draft_lines
SET source_quantity_cell_ref = CASE WHEN source_quantity_cell_ref IN ('L1', 'L8', 'L9', 'L10', 'Y1', 'AH1') THEN NULL ELSE source_quantity_cell_ref END,
    source_unit_price_cell_ref = CASE WHEN source_unit_price_cell_ref IN ('L1', 'L8', 'L9', 'L10', 'Y1', 'AH1') THEN NULL ELSE source_unit_price_cell_ref END,
    source_amount_cell_ref = CASE WHEN source_amount_cell_ref IN ('L1', 'L8', 'L9', 'L10', 'Y1', 'AH1') THEN NULL ELSE source_amount_cell_ref END
WHERE source_quantity_cell_ref IN ('L1', 'L8', 'L9', 'L10', 'Y1', 'AH1')
   OR source_unit_price_cell_ref IN ('L1', 'L8', 'L9', 'L10', 'Y1', 'AH1')
   OR source_amount_cell_ref IN ('L1', 'L8', 'L9', 'L10', 'Y1', 'AH1');
