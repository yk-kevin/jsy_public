UPDATE platform_dropdown_options
SET
  main_menu_label = CASE category_key
    WHEN 'common.status' THEN 'マスタ管理'
    WHEN 'factory.type' THEN 'マスタ管理'
    WHEN 'notification.method' THEN '最終見積'
    WHEN 'production.route' THEN '最終見積'
    WHEN 'proof.status' THEN '校正依頼'
    WHEN 'proof.round' THEN '校正依頼'
    WHEN 'proof.color' THEN '校正依頼'
    WHEN 'proof.appearance_result' THEN '校正依頼'
    WHEN 'proof.sample_feedback' THEN '校正依頼'
    WHEN 'delivery.company' THEN '校正依頼'
    WHEN 'purchase.inspection_result' THEN '最終見積'
    WHEN 'purchase.order_check_result' THEN '最終見積'
    WHEN 'quote.feedback_decision' THEN '見積案件'
    WHEN 'estimate.status_group' THEN '見積案件'
    WHEN 'sales.group' THEN '設定'
    WHEN 'template.sheet_role' THEN 'マスタ管理'
    WHEN 'template.value_type' THEN 'マスタ管理'
    WHEN 'template.visibility' THEN 'マスタ管理'
    WHEN 'template.column_source' THEN 'マスタ管理'
    WHEN 'template.part_material_source' THEN 'マスタ管理'
    WHEN 'delivery.document_type' THEN '見積案件'
    WHEN 'template.output_target_scope' THEN 'マスタ管理'
    ELSE main_menu_label
  END,
  sub_menu_label = CASE category_key
    WHEN 'common.status' THEN '選択肢マスタ'
    WHEN 'factory.type' THEN '工場・仕入先マスタ'
    WHEN 'notification.method' THEN '下版・生産連絡'
    WHEN 'production.route' THEN '下版・生産連絡'
    WHEN 'proof.status' THEN '校正依頼一覧'
    WHEN 'proof.round' THEN '校正依頼一覧'
    WHEN 'proof.color' THEN '校正依頼一覧'
    WHEN 'proof.appearance_result' THEN '校正依頼一覧'
    WHEN 'proof.sample_feedback' THEN '校正依頼一覧'
    WHEN 'delivery.company' THEN '校正依頼一覧'
    WHEN 'purchase.inspection_result' THEN '仕入れ・入荷'
    WHEN 'purchase.order_check_result' THEN '仕入れ・入荷'
    WHEN 'quote.feedback_decision' THEN '見積案件一覧'
    WHEN 'estimate.status_group' THEN '見積案件一覧'
    WHEN 'sales.group' THEN 'ユーザー・権限設定'
    WHEN 'template.sheet_role' THEN '原価マスタ'
    WHEN 'template.value_type' THEN '原価マスタ'
    WHEN 'template.visibility' THEN '原価マスタ'
    WHEN 'template.column_source' THEN '原価マスタ'
    WHEN 'template.part_material_source' THEN '原価マスタ'
    WHEN 'delivery.document_type' THEN '見積案件一覧'
    WHEN 'template.output_target_scope' THEN '原価マスタ'
    ELSE sub_menu_label
  END,
  page_label = CASE category_key
    WHEN 'common.status' THEN '選択肢マスタ'
    WHEN 'factory.type' THEN '工場・仕入先マスタ'
    WHEN 'notification.method' THEN '下版・生産連絡'
    WHEN 'production.route' THEN '下版・生産連絡'
    WHEN 'proof.status' THEN '校正依頼一覧'
    WHEN 'proof.round' THEN '校正依頼一覧'
    WHEN 'proof.color' THEN '校正依頼書'
    WHEN 'proof.appearance_result' THEN '校正品受入・仕分け'
    WHEN 'proof.sample_feedback' THEN '校正品受入・仕分け'
    WHEN 'delivery.company' THEN '校正品受入・仕分け'
    WHEN 'purchase.inspection_result' THEN '仕入れ・入荷'
    WHEN 'purchase.order_check_result' THEN '仕入れ・入荷'
    WHEN 'quote.feedback_decision' THEN '顧客向け見積書'
    WHEN 'estimate.status_group' THEN '見積案件一覧'
    WHEN 'sales.group' THEN 'ユーザー・権限設定'
    WHEN 'template.sheet_role' THEN '原価計算テンプレート'
    WHEN 'template.value_type' THEN '原価計算テンプレート'
    WHEN 'template.visibility' THEN '原価計算テンプレート'
    WHEN 'template.column_source' THEN '原価計算テンプレート'
    WHEN 'template.part_material_source' THEN '原価計算テンプレート'
    WHEN 'delivery.document_type' THEN '数量別原価計算・概算見積ワークベンチ'
    WHEN 'template.output_target_scope' THEN '原価計算テンプレート'
    ELSE page_label
  END,
  field_label = CASE category_key
    WHEN 'common.status' THEN 'ステータス'
    WHEN 'factory.type' THEN '種別'
    WHEN 'notification.method' THEN '通知方式'
    WHEN 'production.route' THEN '生産経路'
    WHEN 'proof.status' THEN 'ステータス'
    WHEN 'proof.round' THEN '校正回数'
    WHEN 'proof.color' THEN '色数'
    WHEN 'proof.appearance_result' THEN '外観確認結果'
    WHEN 'proof.sample_feedback' THEN '顧客フィードバック'
    WHEN 'delivery.company' THEN '配送会社'
    WHEN 'purchase.inspection_result' THEN '検品結果'
    WHEN 'purchase.order_check_result' THEN '発注書内容確認'
    WHEN 'quote.feedback_decision' THEN '顧客回答登録'
    WHEN 'estimate.status_group' THEN 'ステータス'
    WHEN 'sales.group' THEN '営業グループ'
    WHEN 'template.sheet_role' THEN 'Sheet 役割'
    WHEN 'template.value_type' THEN '値型'
    WHEN 'template.visibility' THEN '公開範囲'
    WHEN 'template.column_source' THEN '列データソース'
    WHEN 'template.part_material_source' THEN '部材・材料ソース項目'
    WHEN 'delivery.document_type' THEN '納品書類'
    WHEN 'template.output_target_scope' THEN 'テンプレート出力先'
    ELSE field_label
  END
WHERE category_key IN (
  'common.status',
  'factory.type',
  'notification.method',
  'production.route',
  'proof.status',
  'proof.round',
  'proof.color',
  'proof.appearance_result',
  'proof.sample_feedback',
  'delivery.company',
  'purchase.inspection_result',
  'purchase.order_check_result',
  'quote.feedback_decision',
  'estimate.status_group',
  'sales.group',
  'template.sheet_role',
  'template.value_type',
  'template.visibility',
  'template.column_source',
  'template.part_material_source',
  'delivery.document_type',
  'template.output_target_scope'
);
