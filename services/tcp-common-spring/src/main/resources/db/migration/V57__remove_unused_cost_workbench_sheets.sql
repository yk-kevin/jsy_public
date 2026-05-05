DELETE FROM quote_cost_grid_workbook_cells
WHERE workbook_sheet_id IN (
  SELECT workbook_sheet_id
  FROM quote_cost_grid_workbook_sheets
  WHERE sheet_role IN ('helper_calculator', 'spec_template', 'style_detail_template', 'content_template')
     OR sheet_role LIKE 'disabled_%'
);

DELETE FROM quote_cost_grid_workbook_columns
WHERE workbook_sheet_id IN (
  SELECT workbook_sheet_id
  FROM quote_cost_grid_workbook_sheets
  WHERE sheet_role IN ('helper_calculator', 'spec_template', 'style_detail_template', 'content_template')
     OR sheet_role LIKE 'disabled_%'
);

DELETE FROM quote_cost_grid_workbook_rows
WHERE workbook_sheet_id IN (
  SELECT workbook_sheet_id
  FROM quote_cost_grid_workbook_sheets
  WHERE sheet_role IN ('helper_calculator', 'spec_template', 'style_detail_template', 'content_template')
     OR sheet_role LIKE 'disabled_%'
);

DELETE FROM quote_cost_grid_workbook_sheets
WHERE sheet_role IN ('helper_calculator', 'spec_template', 'style_detail_template', 'content_template')
   OR sheet_role LIKE 'disabled_%';

DELETE FROM quote_cost_grid_template_cells
WHERE template_sheet_id IN (
  SELECT template_sheet_id
  FROM quote_cost_grid_template_sheets
  WHERE sheet_role = 'helper_calculator'
);

DELETE FROM quote_cost_grid_template_columns
WHERE template_sheet_id IN (
  SELECT template_sheet_id
  FROM quote_cost_grid_template_sheets
  WHERE sheet_role = 'helper_calculator'
);

DELETE FROM quote_cost_grid_template_rows
WHERE template_sheet_id IN (
  SELECT template_sheet_id
  FROM quote_cost_grid_template_sheets
  WHERE sheet_role = 'helper_calculator'
);

DELETE FROM quote_cost_grid_template_sheets
WHERE sheet_role = 'helper_calculator';
