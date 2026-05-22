-- V11 acceptance fix: the MOVIC acrylic template inherited legacy Chinese
-- formula labels. The grid evaluator only supports cell references or current
-- column labels, so normalize amount formulas to the Japanese column labels
-- used by the template and repair already-created workbooks.

UPDATE quote_cost_grid_template_cells
SET formula_text = '発注数量*単価'
WHERE formula_text LIKE '%订购数量%';

UPDATE quote_cost_grid_workbook_cells
SET formula_text = CONCAT('=AC', SUBSTRING(cell_ref, 3), '*AF', SUBSTRING(cell_ref, 3)),
    error_message = NULL
WHERE column_key = 'AH'
  AND row_key <> 'summary'
  AND (
    formula_text LIKE '%订购数量%'
    OR formula_text LIKE '%????%'
    OR error_message LIKE '%订购数量%'
  );
