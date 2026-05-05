UPDATE platform_dropdown_options
SET option_label = '原価単価',
    remark = '成本模板列设计中的显式成本单价来源字段'
WHERE category_key = 'template.part_material_source'
  AND option_code = 'unitPrice';

UPDATE quote_cost_grid_template_columns
SET label = '成本单价'
WHERE template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE sheet_role = 'cost_quantity'
  )
  AND label = '原価単価';
