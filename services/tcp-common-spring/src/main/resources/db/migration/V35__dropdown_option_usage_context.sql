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
    WHEN 'factory.type' THEN 'マスタ管理'
    WHEN 'notification.method' THEN '最終見積'
    WHEN 'production.route' THEN '最終見積'
    WHEN 'proof.status' THEN '校正依赖'
    WHEN 'proof.round' THEN '校正依赖'
    WHEN 'proof.color' THEN '校正依赖'
    WHEN 'proof.appearance_result' THEN '校正依赖'
    WHEN 'proof.sample_feedback' THEN '校正依赖'
    WHEN 'delivery.company' THEN '校正依赖'
    WHEN 'purchase.inspection_result' THEN '最終見積'
    WHEN 'purchase.order_check_result' THEN '最終見積'
    WHEN 'quote.feedback_decision' THEN '见积案件'
    WHEN 'estimate.status_group' THEN '见积案件'
    WHEN 'sales.group' THEN '設定'
    WHEN 'template.sheet_role' THEN 'マスタ管理'
    WHEN 'template.value_type' THEN 'マスタ管理'
    WHEN 'template.visibility' THEN 'マスタ管理'
    WHEN 'template.column_source' THEN 'マスタ管理'
    WHEN 'template.part_material_source' THEN 'マスタ管理'
    WHEN 'delivery.document_type' THEN '见积案件'
    WHEN 'template.output_target_scope' THEN 'マスタ管理'
    ELSE main_menu_label
  END,
  sub_menu_label = CASE category_key
    WHEN 'common.status' THEN '通用'
    WHEN 'factory.type' THEN '原価マスタ'
    WHEN 'notification.method' THEN '下版・生産連絡'
    WHEN 'production.route' THEN '下版・生産連絡'
    WHEN 'proof.status' THEN '校正依赖一览'
    WHEN 'proof.round' THEN '校正依赖一览'
    WHEN 'proof.color' THEN '校正依頼書詳細'
    WHEN 'proof.appearance_result' THEN '校正品受入・仕分け'
    WHEN 'proof.sample_feedback' THEN '校正品受入・仕分け'
    WHEN 'delivery.company' THEN '校正品受入・仕分け'
    WHEN 'purchase.inspection_result' THEN '仕入・入荷'
    WHEN 'purchase.order_check_result' THEN '仕入・入荷'
    WHEN 'quote.feedback_decision' THEN '見積書'
    WHEN 'estimate.status_group' THEN '见积案件一览'
    WHEN 'sales.group' THEN 'ユーザー・権限設定'
    WHEN 'template.sheet_role' THEN '原価マスタ'
    WHEN 'template.value_type' THEN '原価マスタ'
    WHEN 'template.visibility' THEN '原価マスタ'
    WHEN 'template.column_source' THEN '原価マスタ'
    WHEN 'template.part_material_source' THEN '原価マスタ'
    WHEN 'delivery.document_type' THEN '原价计算'
    WHEN 'template.output_target_scope' THEN '原価マスタ'
    ELSE sub_menu_label
  END,
  page_label = CASE category_key
    WHEN 'common.status' THEN '複数画面共通'
    WHEN 'factory.type' THEN '工場・仕入先マスタ'
    WHEN 'notification.method' THEN '下版・生産連絡'
    WHEN 'production.route' THEN '下版・生産連絡'
    WHEN 'proof.status' THEN '校正依赖一览'
    WHEN 'proof.round' THEN '校正依赖一览'
    WHEN 'proof.color' THEN '校正依頼書詳細'
    WHEN 'proof.appearance_result' THEN '校正品受入・仕分け'
    WHEN 'proof.sample_feedback' THEN '校正品受入・仕分け'
    WHEN 'delivery.company' THEN '校正品受入・仕分け'
    WHEN 'purchase.inspection_result' THEN '仕入・入荷'
    WHEN 'purchase.order_check_result' THEN '仕入・入荷'
    WHEN 'quote.feedback_decision' THEN '概算見積書'
    WHEN 'estimate.status_group' THEN '见积案件一览'
    WHEN 'sales.group' THEN 'ユーザー・権限設定'
    WHEN 'template.sheet_role' THEN '原価計算テンプレート'
    WHEN 'template.value_type' THEN '原価計算テンプレート'
    WHEN 'template.visibility' THEN '原価計算テンプレート'
    WHEN 'template.column_source' THEN '原価計算テンプレート'
    WHEN 'template.part_material_source' THEN '原価計算テンプレート'
    WHEN 'delivery.document_type' THEN '原価計算'
    WHEN 'template.output_target_scope' THEN '原価計算テンプレート'
    ELSE page_label
  END,
  field_label = CASE category_key
    WHEN 'common.status' THEN 'ステータス'
    WHEN 'factory.type' THEN '工場区分'
    WHEN 'notification.method' THEN '通知方式'
    WHEN 'production.route' THEN '生産ルート'
    WHEN 'proof.status' THEN '校正ステータス'
    WHEN 'proof.round' THEN '校正回数'
    WHEN 'proof.color' THEN '印刷色'
    WHEN 'proof.appearance_result' THEN '外観確認結果'
    WHEN 'proof.sample_feedback' THEN '顧客校正品回答'
    WHEN 'delivery.company' THEN '配送会社'
    WHEN 'purchase.inspection_result' THEN '検品結果'
    WHEN 'purchase.order_check_result' THEN '発注照合結果'
    WHEN 'quote.feedback_decision' THEN '見積回答方針'
    WHEN 'estimate.status_group' THEN 'ステータス絞り込み'
    WHEN 'sales.group' THEN '営業グループ'
    WHEN 'template.sheet_role' THEN 'シート役割'
    WHEN 'template.value_type' THEN '項目タイプ'
    WHEN 'template.visibility' THEN '公開範囲'
    WHEN 'template.column_source' THEN '列データ参照元'
    WHEN 'template.part_material_source' THEN '部材・材料ソース項目'
    WHEN 'delivery.document_type' THEN '納品書類'
    WHEN 'template.output_target_scope' THEN 'テンプレート出力対象'
    ELSE field_label
  END;

CREATE INDEX idx_platform_dropdown_options_usage
  ON platform_dropdown_options (main_menu_label, sub_menu_label, page_label, category_key);
