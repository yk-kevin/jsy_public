INSERT INTO platform_dropdown_options
  (category_key, option_code, option_label, sort_order, status, remark, main_menu_label, sub_menu_label, page_label, field_label)
VALUES
  ('sample.department', 'PRODUCT_PLANNING', '商品企画部', 10, 'ACTIVE', '样品内部分发部门', '校正依頼', '校正依頼一覧', '校正品受入・仕分け', '样品分发部门'),
  ('sample.department', 'SALES', '営業部', 20, 'ACTIVE', '样品内部分发部门', '校正依頼', '校正依頼一覧', '校正品受入・仕分け', '样品分发部门'),
  ('sample.department', 'QUALITY_CHECK', '品質確認', 30, 'ACTIVE', '样品内部分发部门', '校正依頼', '校正依頼一覧', '校正品受入・仕分け', '样品分发部门'),
  ('sample.department', 'ARCHIVE', '社内保管', 40, 'ACTIVE', '样品内部分发部门', '校正依頼', '校正依頼一覧', '校正品受入・仕分け', '样品分发部门')
ON DUPLICATE KEY UPDATE
  option_label = VALUES(option_label),
  sort_order = VALUES(sort_order),
  status = VALUES(status),
  remark = VALUES(remark),
  main_menu_label = VALUES(main_menu_label),
  sub_menu_label = VALUES(sub_menu_label),
  page_label = VALUES(page_label),
  field_label = VALUES(field_label),
  updated_at = CURRENT_TIMESTAMP;
