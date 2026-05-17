INSERT INTO platform_dropdown_options
  (category_key, main_menu_label, sub_menu_label, page_label, field_label, option_code, option_label, sort_order, status, remark)
VALUES
  ('proof.sample_feedback', '校正依頼', '校正品受入・仕分け', '校正品受入・仕分け', '顧客サンプル判定', 'ok', 'OK', 10, 'ACTIVE', 'サンプル OK。下版・生産連絡へ進めます'),
  ('proof.sample_feedback', '校正依頼', '校正品受入・仕分け', '校正品受入・仕分け', '顧客サンプル判定', 'partial', '一部不満', 20, 'ACTIVE', '不満理由を記録し、営業判断で再校正の要否を決めます'),
  ('proof.sample_feedback', '校正依頼', '校正品受入・仕分け', '校正品受入・仕分け', '顧客サンプル判定', 'reproof', '再校正', 30, 'ACTIVE', '校正依頼書へ戻し、次回校正を作成します'),
  ('quote.feedback_decision', '見積案件', '見積案件一覧', '概算見積書', '顧客フィードバック', 'sample', 'サンプル確認へ進む', 10, 'ACTIVE', '概算見積フィードバック'),
  ('quote.feedback_decision', '見積案件', '見積案件一覧', '概算見積書', '顧客フィードバック', 'change', '条件変更・再見積', 20, 'ACTIVE', '概算見積フィードバック'),
  ('quote.feedback_decision', '見積案件', '見積案件一覧', '概算見積書', '顧客フィードバック', 'lost', '失注', 30, 'ACTIVE', '概算見積フィードバック'),
  ('proof.template_field_type', 'マスタ管理', '校正依頼書テンプレート', '校正依頼書テンプレート', 'フィールド種別', 'input', '入力欄', 10, 'ACTIVE', '校正依頼書テンプレートのフィールド種別'),
  ('proof.template_field_type', 'マスタ管理', '校正依頼書テンプレート', '校正依頼書テンプレート', 'フィールド種別', 'textarea', '複数行入力', 20, 'ACTIVE', '校正依頼書テンプレートのフィールド種別'),
  ('proof.template_field_type', 'マスタ管理', '校正依頼書テンプレート', '校正依頼書テンプレート', 'フィールド種別', 'select', '選択式', 30, 'ACTIVE', '校正依頼書テンプレートのフィールド種別'),
  ('proof.template_field_type', 'マスタ管理', '校正依頼書テンプレート', '校正依頼書テンプレート', 'フィールド種別', 'date', '日付', 40, 'ACTIVE', '校正依頼書テンプレートのフィールド種別'),
  ('proof.template_field_type', 'マスタ管理', '校正依頼書テンプレート', '校正依頼書テンプレート', 'フィールド種別', 'number', '数値', 50, 'ACTIVE', '校正依頼書テンプレートのフィールド種別'),
  ('proof.template_field_type', 'マスタ管理', '校正依頼書テンプレート', '校正依頼書テンプレート', 'フィールド種別', 'file', 'ファイル添付', 60, 'ACTIVE', '校正依頼書テンプレートのフィールド種別'),
  ('sample.department', '校正依頼', '校正依頼一覧', '校正品受入・仕分け', 'サンプル配布部門', 'PRODUCT_PLANNING', '商品企画部', 10, 'ACTIVE', 'サンプル社内配布部門'),
  ('sample.department', '校正依頼', '校正依頼一覧', '校正品受入・仕分け', 'サンプル配布部門', 'SALES', '営業部', 20, 'ACTIVE', 'サンプル社内配布部門'),
  ('sample.department', '校正依頼', '校正依頼一覧', '校正品受入・仕分け', 'サンプル配布部門', 'QUALITY_CHECK', '品質確認', 30, 'ACTIVE', 'サンプル社内配布部門'),
  ('sample.department', '校正依頼', '校正依頼一覧', '校正品受入・仕分け', 'サンプル配布部門', 'ARCHIVE', '社内保管', 40, 'ACTIVE', 'サンプル社内配布部門'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'PROOF_REQUEST_CREATED', '校正依頼準備中', 10, 'ACTIVE', '営業が校正依頼書、スタイル明細、顧客資料を準備中'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'PLATEMAKING_IN_PROGRESS', '制版処理中', 20, 'ACTIVE', '営業から制版へ送信済み。制版が資料を補足中'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'PROOF_SAMPLE_IN_PROGRESS', '校正品製作中', 30, 'ACTIVE', '工場共有後、工場が校正品を製作中'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'PROOF_SAMPLE_RECEIVING', '校正品受入・フィードバック登録中', 40, 'ACTIVE', '営業が受入、配布、顧客フィードバックを登録中'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'REPROOF_REQUIRED', '再校正必要', 50, 'ACTIVE', '現在のラウンドに再製作対象スタイルがあります'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'PROOF_APPROVED', '校了', 60, 'ACTIVE', '現在のラウンドの全スタイルが OK'),
  ('proof.round_group', '校正依頼', '校正依頼一覧', '校正依頼一覧', '校正ラウンド', 'FIRST_PROOF', '初回校正', 10, 'ACTIVE', 'round_no = 1'),
  ('proof.round_group', '校正依頼', '校正依頼一覧', '校正依頼一覧', '校正ラウンド', 'REPROOF', '再校正', 20, 'ACTIVE', 'round_no >= 2'),
  ('production.purchase.stage', '最終見積', '下版・生産連絡', '生産指示・仕入一覧', 'ステージ', 'productionContact', '下版・生産連絡', 10, 'ACTIVE', '下版・生産・仕入一覧ステータスフィルター'),
  ('production.purchase.stage', '最終見積', '下版・生産連絡', '生産指示・仕入一覧', 'ステージ', 'productionInProgress', '生産中', 20, 'ACTIVE', '下版・生産・仕入一覧ステータスフィルター'),
  ('production.purchase.stage', '最終見積', '下版・生産連絡', '生産指示・仕入一覧', 'ステージ', 'productionCompleted', '生産完了', 30, 'ACTIVE', '下版・生産・仕入一覧ステータスフィルター'),
  ('production.purchase.stage', '最終見積', '下版・生産連絡', '生産指示・仕入一覧', 'ステージ', 'finalQuote', '最終見積', 40, 'ACTIVE', '下版・生産・仕入一覧ステータスフィルター'),
  ('production.purchase.stage', '最終見積', '下版・生産連絡', '生産指示・仕入一覧', 'ステージ', 'posted', '計上済み', 50, 'ACTIVE', '下版・生産・仕入一覧ステータスフィルター')
ON DUPLICATE KEY UPDATE
  main_menu_label = VALUES(main_menu_label),
  sub_menu_label = VALUES(sub_menu_label),
  page_label = VALUES(page_label),
  field_label = VALUES(field_label),
  option_label = VALUES(option_label),
  sort_order = VALUES(sort_order),
  status = VALUES(status),
  remark = VALUES(remark);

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
    WHEN 'common.status' THEN '共通マスタ'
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
    WHEN 'quote.feedback_decision' THEN '見積案件一覧'
    WHEN 'estimate.status_group' THEN '見積案件一覧'
    WHEN 'sales.group' THEN 'ユーザー・権限設定'
    WHEN 'template.sheet_role' THEN '原価マスタ'
    WHEN 'template.value_type' THEN '原価マスタ'
    WHEN 'template.visibility' THEN '原価マスタ'
    WHEN 'template.column_source' THEN '原価マスタ'
    WHEN 'template.part_material_source' THEN '原価マスタ'
    WHEN 'delivery.document_type' THEN '数量別原価計算'
    WHEN 'template.output_target_scope' THEN '原価マスタ'
    ELSE sub_menu_label
  END,
  page_label = CASE category_key
    WHEN 'common.status' THEN '共通マスタ'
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
    WHEN 'quote.feedback_decision' THEN '概算見積書'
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
    WHEN 'factory.type' THEN '工場種別'
    WHEN 'notification.method' THEN '通知方式'
    WHEN 'production.route' THEN '生産ルート'
    WHEN 'proof.status' THEN '校正ステータス'
    WHEN 'proof.round' THEN '校正回数'
    WHEN 'proof.color' THEN '印刷色'
    WHEN 'proof.appearance_result' THEN '外観確認結果'
    WHEN 'proof.sample_feedback' THEN '顧客サンプル判定'
    WHEN 'delivery.company' THEN '配送会社'
    WHEN 'purchase.inspection_result' THEN '検品結果'
    WHEN 'purchase.order_check_result' THEN '発注書照合結果'
    WHEN 'quote.feedback_decision' THEN '顧客フィードバック'
    WHEN 'estimate.status_group' THEN 'ステータス'
    WHEN 'sales.group' THEN '営業グループ'
    WHEN 'template.sheet_role' THEN 'シート役割'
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

UPDATE platform_part_material_processors
SET remark = CASE
    WHEN is_default THEN '部材・材料マスタの既定加工先'
    ELSE '仕入先単価から移行'
  END
WHERE remark IS NOT NULL
  AND status = 'ACTIVE'
  AND sort_order IN (10, 20);

UPDATE production_proof_receivings
SET status = '顧客フィードバック待ち'
WHERE proof_receiving_id = 128;

UPDATE core_case_status_history
SET reason = CASE
    WHEN reason LIKE '%OK%' AND reason LIKE '%下版%'
      THEN 'サンプルOK・下版待ち'
    WHEN reason LIKE 'スタイル%' AND reason LIKE '%OK%'
      THEN 'スタイルフィードバック: 全スタイルOK'
    ELSE reason
  END,
  remark = CASE
    WHEN remark LIKE '%OK%' AND remark LIKE '%下版%'
      THEN 'サンプルOK・下版待ち'
    WHEN remark LIKE 'スタイル%' AND remark LIKE '%OK%'
      THEN 'スタイルフィードバック: 全スタイルOK'
    ELSE remark
  END
WHERE (reason LIKE '%OK%' AND reason LIKE '%下版%')
  OR (reason LIKE 'スタイル%' AND reason LIKE '%OK%')
  OR (remark LIKE '%OK%' AND remark LIKE '%下版%')
  OR (remark LIKE 'スタイル%' AND remark LIKE '%OK%');

UPDATE production_status_history
SET action = CASE
    WHEN action LIKE '工場生産%' AND action LIKE '%完了'
      THEN '工場生産・発送完了'
    WHEN action LIKE 'スタイル%' AND action LIKE '%再校正%'
      THEN 'スタイルフィードバック: 再校正あり'
    ELSE action
  END,
  remark = CASE
    WHEN remark LIKE '工場生産%' AND remark LIKE '%完了'
      THEN '工場生産・発送完了'
    WHEN remark LIKE 'スタイル%' AND remark LIKE '%再校正%'
      THEN 'スタイルフィードバック: 再校正あり'
    ELSE remark
  END
WHERE (action LIKE '工場生産%' AND action LIKE '%完了')
  OR (action LIKE 'スタイル%' AND action LIKE '%再校正%')
  OR (remark LIKE '工場生産%' AND remark LIKE '%完了')
  OR (remark LIKE 'スタイル%' AND remark LIKE '%再校正%');

UPDATE business_files
SET remark = 'サーバー生成売上取込ファイル'
WHERE remark LIKE '%生成%'
  AND remark LIKE '%売上取込ファイル%';

UPDATE platform_roles
SET role_name = '営業責任者',
    description = '営業責任者。第1段階では管理者権限で運用'
WHERE role_code = 'SALES_MANAGER';

UPDATE quote_cost_grid_template_columns
SET label = CASE column_key
    WHEN 'B' THEN '部材'
    WHEN 'G' THEN '寸法'
    WHEN 'Y' THEN '部材納期'
    WHEN 'AF' THEN '単価'
    WHEN 'AC' THEN '発注数量'
    ELSE label
  END
WHERE column_key IN ('B', 'G', 'Y', 'AF', 'AC')
  AND template_sheet_id IN (
    SELECT template_sheet_id
    FROM quote_cost_grid_template_sheets
    WHERE template_version_id = 1
      AND sheet_role = 'cost_quantity'
  );

UPDATE production_delivery_document_confirmations
SET document_title = '量産納品書'
WHERE document_kind = 'mass'
  AND document_title IS NOT NULL;

UPDATE production_delivery_document_confirmations
SET document_title = 'サンプル納品書'
WHERE document_kind = 'sample'
  AND document_title IS NOT NULL;
