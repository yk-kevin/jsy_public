-- Existing workbooks may still have summary formulas that start at row 1.
-- After removing assumption rows, summary ranges must start from detail rows.

UPDATE quote_cost_grid_workbook_cells
SET formula_text = '=SUM(AH13:AH41)',
    calculated_value = NULL,
    error_message = NULL,
    overridden = FALSE
WHERE workbook_sheet_id IN (
    SELECT workbook_sheet_id
    FROM quote_cost_grid_workbook_sheets
    WHERE sheet_role = 'cost_quantity'
  )
  AND row_key = 'summary'
  AND column_key = 'AH'
  AND formula_text = '=SUM(AH1:AH41)';
