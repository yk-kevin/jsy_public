ALTER TABLE platform_dropdown_options
  ADD COLUMN main_menu_label VARCHAR(100) NULL;

ALTER TABLE platform_dropdown_options
  ADD COLUMN sub_menu_label VARCHAR(100) NULL;

ALTER TABLE platform_dropdown_options
  ADD COLUMN page_label VARCHAR(120) NULL;

ALTER TABLE platform_dropdown_options
  ADD COLUMN field_label VARCHAR(120) NULL;

UPDATE platform_dropdown_options
SET
  main_menu_label = CASE category_key
    WHEN 'common.status' THEN '全局'
    WHEN 'factory.type' THEN '主数据管理'
    WHEN 'notification.method' THEN '最终报价'
    WHEN 'production.route' THEN '最终报价'
    WHEN 'proof.status' THEN '校正依赖'
    WHEN 'proof.round' THEN '校正依赖'
    WHEN 'proof.color' THEN '校正依赖'
    WHEN 'proof.appearance_result' THEN '校正依赖'
    WHEN 'proof.sample_feedback' THEN '校正依赖'
    WHEN 'delivery.company' THEN '校正依赖'
    WHEN 'purchase.inspection_result' THEN '最终报价'
    WHEN 'purchase.order_check_result' THEN '最终报价'
    WHEN 'quote.feedback_decision' THEN '见积案件'
    WHEN 'estimate.status_group' THEN '见积案件'
    WHEN 'sales.group' THEN '设置'
    WHEN 'template.sheet_role' THEN '主数据管理'
    WHEN 'template.value_type' THEN '主数据管理'
    WHEN 'template.visibility' THEN '主数据管理'
    WHEN 'template.column_source' THEN '主数据管理'
    WHEN 'template.part_material_source' THEN '主数据管理'
    WHEN 'delivery.document_type' THEN '见积案件'
    WHEN 'template.output_target_scope' THEN '主数据管理'
    ELSE main_menu_label
  END,
  sub_menu_label = CASE category_key
    WHEN 'common.status' THEN '通用'
    WHEN 'factory.type' THEN '成本主数据'
    WHEN 'notification.method' THEN '下版・生产联络'
    WHEN 'production.route' THEN '下版・生产联络'
    WHEN 'proof.status' THEN '校正依赖一览'
    WHEN 'proof.round' THEN '校正依赖一览'
    WHEN 'proof.color' THEN '校正依赖书详情'
    WHEN 'proof.appearance_result' THEN '校正品受入・仕分け'
    WHEN 'proof.sample_feedback' THEN '校正品受入・仕分け'
    WHEN 'delivery.company' THEN '校正品受入・仕分け'
    WHEN 'purchase.inspection_result' THEN '仕入・入荷'
    WHEN 'purchase.order_check_result' THEN '仕入・入荷'
    WHEN 'quote.feedback_decision' THEN '报价书'
    WHEN 'estimate.status_group' THEN '见积案件一览'
    WHEN 'sales.group' THEN '用户・权限设置'
    WHEN 'template.sheet_role' THEN '成本主数据'
    WHEN 'template.value_type' THEN '成本主数据'
    WHEN 'template.visibility' THEN '成本主数据'
    WHEN 'template.column_source' THEN '成本主数据'
    WHEN 'template.part_material_source' THEN '成本主数据'
    WHEN 'delivery.document_type' THEN '原价计算'
    WHEN 'template.output_target_scope' THEN '成本主数据'
    ELSE sub_menu_label
  END,
  page_label = CASE category_key
    WHEN 'common.status' THEN '多页面共通'
    WHEN 'factory.type' THEN '工厂 / 供应商主数据'
    WHEN 'notification.method' THEN '下版・生产联络'
    WHEN 'production.route' THEN '下版・生产联络'
    WHEN 'proof.status' THEN '校正依赖一览'
    WHEN 'proof.round' THEN '校正依赖一览'
    WHEN 'proof.color' THEN '校正依赖书详情'
    WHEN 'proof.appearance_result' THEN '校正品受入・仕分け'
    WHEN 'proof.sample_feedback' THEN '校正品受入・仕分け'
    WHEN 'delivery.company' THEN '校正品受入・仕分け'
    WHEN 'purchase.inspection_result' THEN '仕入・入荷'
    WHEN 'purchase.order_check_result' THEN '仕入・入荷'
    WHEN 'quote.feedback_decision' THEN '概算报价书'
    WHEN 'estimate.status_group' THEN '见积案件一览'
    WHEN 'sales.group' THEN '用户・权限设置'
    WHEN 'template.sheet_role' THEN '成本计算模板'
    WHEN 'template.value_type' THEN '成本计算模板'
    WHEN 'template.visibility' THEN '成本计算模板'
    WHEN 'template.column_source' THEN '成本计算模板'
    WHEN 'template.part_material_source' THEN '成本计算模板'
    WHEN 'delivery.document_type' THEN '原价计算'
    WHEN 'template.output_target_scope' THEN '成本计算模板'
    ELSE page_label
  END,
  field_label = CASE category_key
    WHEN 'common.status' THEN '状态'
    WHEN 'factory.type' THEN '工厂类型'
    WHEN 'notification.method' THEN '通知方式'
    WHEN 'production.route' THEN '生产路线'
    WHEN 'proof.status' THEN '校正状态'
    WHEN 'proof.round' THEN '校正次数'
    WHEN 'proof.color' THEN '印刷色'
    WHEN 'proof.appearance_result' THEN '外观结果'
    WHEN 'proof.sample_feedback' THEN '客户样品反馈'
    WHEN 'delivery.company' THEN '配送公司'
    WHEN 'purchase.inspection_result' THEN '检品结果'
    WHEN 'purchase.order_check_result' THEN '发注照合结果'
    WHEN 'quote.feedback_decision' THEN '报价反馈决策'
    WHEN 'estimate.status_group' THEN '状态筛选'
    WHEN 'sales.group' THEN '营业组'
    WHEN 'template.sheet_role' THEN 'Sheet 角色'
    WHEN 'template.value_type' THEN '字段类型'
    WHEN 'template.visibility' THEN '公开范围'
    WHEN 'template.column_source' THEN '列数据来源'
    WHEN 'template.part_material_source' THEN '部件/材料来源字段'
    WHEN 'delivery.document_type' THEN '纳品书类'
    WHEN 'template.output_target_scope' THEN '模板输出对象'
    ELSE field_label
  END;

CREATE INDEX idx_platform_dropdown_options_usage
  ON platform_dropdown_options (main_menu_label, sub_menu_label, page_label, category_key);
