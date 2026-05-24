DELETE FROM quote_cost_grid_template_cells
WHERE template_sheet_id IN (
  SELECT template_sheet_id
  FROM quote_cost_grid_template_sheets
  WHERE sheet_role IN ('helper_calculator', 'spec_template', 'style_detail_template', 'content_template')
     OR sheet_role LIKE 'disabled_%'
);

DELETE FROM quote_cost_grid_template_columns
WHERE template_sheet_id IN (
  SELECT template_sheet_id
  FROM quote_cost_grid_template_sheets
  WHERE sheet_role IN ('helper_calculator', 'spec_template', 'style_detail_template', 'content_template')
     OR sheet_role LIKE 'disabled_%'
);

DELETE FROM quote_cost_grid_template_rows
WHERE template_sheet_id IN (
  SELECT template_sheet_id
  FROM quote_cost_grid_template_sheets
  WHERE sheet_role IN ('helper_calculator', 'spec_template', 'style_detail_template', 'content_template')
     OR sheet_role LIKE 'disabled_%'
);

DELETE FROM quote_cost_grid_template_sheets
WHERE sheet_role IN ('helper_calculator', 'spec_template', 'style_detail_template', 'content_template')
   OR sheet_role LIKE 'disabled_%';

UPDATE platform_dropdown_options
SET status = 'INACTIVE',
    updated_at = CURRENT_TIMESTAMP
WHERE category_key = 'template.sheet_role'
  AND option_code IN ('helper_calculator', 'spec_template', 'style_detail_template', 'content_template');
