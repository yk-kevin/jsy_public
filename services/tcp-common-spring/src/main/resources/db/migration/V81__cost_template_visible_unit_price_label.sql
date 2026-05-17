UPDATE platform_dropdown_options
SET option_label = '原価単価',
    remark = '原価テンプレート列設定の明示的な原価単価参照項目'
WHERE category_key = 'template.part_material_source'
  AND option_code = 'unitPrice';

UPDATE quote_cost_grid_template_columns
SET label = '原価単価'
WHERE template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE sheet_role = 'cost_quantity'
  )
  AND label = '原価単価';
