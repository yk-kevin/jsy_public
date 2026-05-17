CREATE TABLE IF NOT EXISTS platform_dropdown_options (
  dropdown_option_id BIGINT PRIMARY KEY AUTO_INCREMENT,
  category_key VARCHAR(100) NOT NULL,
  option_code VARCHAR(100) NOT NULL,
  option_label VARCHAR(200) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  remark VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_platform_dropdown_options_category_code (category_key, option_code),
  INDEX idx_platform_dropdown_options_category (category_key, status, sort_order, dropdown_option_id)
);

ALTER TABLE platform_factories ADD COLUMN sort_order INT NOT NULL DEFAULT 0;
ALTER TABLE platform_processes ADD COLUMN sort_order INT NOT NULL DEFAULT 0;
ALTER TABLE platform_size_options ADD COLUMN sort_order INT NOT NULL DEFAULT 0;
ALTER TABLE platform_print_specs ADD COLUMN sort_order INT NOT NULL DEFAULT 0;

UPDATE platform_factories SET sort_order = factory_id * 10 WHERE sort_order = 0;
UPDATE platform_processes SET sort_order = process_id * 10 WHERE sort_order = 0;
UPDATE platform_size_options SET sort_order = size_option_id * 10 WHERE sort_order = 0;
UPDATE platform_print_specs SET sort_order = print_spec_id * 10 WHERE sort_order = 0;

INSERT INTO platform_dropdown_options (category_key, option_code, option_label, sort_order, status, remark)
VALUES
  ('common.status', 'ACTIVE', '有効', 10, 'ACTIVE', '共通ステータス'),
  ('common.status', 'INACTIVE', '無効', 20, 'ACTIVE', '共通ステータス'),
  ('factory.type', '自社', '自社', 10, 'ACTIVE', '工場・仕入先種別'),
  ('factory.type', '外包', '外包', 20, 'ACTIVE', '工場・仕入先種別'),
  ('factory.type', '海外', '海外', 30, 'ACTIVE', '工場・仕入先種別'),
  ('factory.type', '仕入先', '仕入先', 40, 'ACTIVE', '工場・仕入先種別'),
  ('notification.method', 'FAX', 'FAX', 10, 'ACTIVE', '通知方式'),
  ('notification.method', 'システム通知', 'システム通知', 20, 'ACTIVE', '通知方式'),
  ('notification.method', 'メール', 'メール', 30, 'ACTIVE', '通知方式'),
  ('production.route', '自社工場', '自社工場', 10, 'ACTIVE', '生産ルート'),
  ('production.route', '外包工場', '外包工場', 20, 'ACTIVE', '生産ルート'),
  ('production.route', '海外工場', '海外工場', 30, 'ACTIVE', '生産ルート'),
  ('proof.status', '営業作成中', '営業作成中', 10, 'ACTIVE', '校正ステータス'),
  ('proof.status', '制版依頼済み', '制版依頼済み', 20, 'ACTIVE', '校正ステータス'),
  ('proof.status', '制版中', '制版中', 30, 'ACTIVE', '校正ステータス'),
  ('proof.status', '工場共有済み', '工場共有済み', 40, 'ACTIVE', '校正ステータス'),
  ('proof.status', '工場制作中', '工場制作中', 50, 'ACTIVE', '校正ステータス'),
  ('proof.status', '校正品完成', '校正品完成', 60, 'ACTIVE', '校正ステータス'),
  ('proof.status', '営業受入済み', '営業受入済み', 70, 'ACTIVE', '校正ステータス'),
  ('proof.status', '顧客確認中', '顧客確認中', 80, 'ACTIVE', '校正ステータス'),
  ('proof.status', '再校正', '再校正', 90, 'ACTIVE', '校正ステータス'),
  ('proof.status', '完了', '完了', 100, 'ACTIVE', '校正ステータス'),
  ('proof.round', '第1回', '第1回', 10, 'ACTIVE', '校正回数'),
  ('proof.round', '第2回', '第2回', 20, 'ACTIVE', '校正回数'),
  ('proof.color', '4C', '4C', 10, 'ACTIVE', '校正色'),
  ('proof.color', '特色', '特色', 20, 'ACTIVE', '校正色'),
  ('proof.appearance_result', '問題なし', '問題なし', 10, 'ACTIVE', '校正品受入外観'),
  ('proof.appearance_result', '軽微な傷あり', '軽微な傷あり', 20, 'ACTIVE', '校正品受入外観'),
  ('proof.appearance_result', '要確認', '要確認', 30, 'ACTIVE', '校正品受入外観'),
  ('proof.sample_feedback', 'ok', 'OK', 10, 'ACTIVE', '校正品OK、下版・生産連絡へ進む'),
  ('proof.sample_feedback', 'partial', '一部不満', 20, 'ACTIVE', '不満理由を記録し、営業が再校正の要否を判断'),
  ('proof.sample_feedback', 'reproof', '再校正', 30, 'ACTIVE', '校正依頼書へ戻り、次回校正を作成'),
  ('delivery.company', 'ヤマト運輸', 'ヤマト運輸', 10, 'ACTIVE', '配送会社'),
  ('delivery.company', '佐川急便', '佐川急便', 20, 'ACTIVE', '配送会社'),
  ('purchase.inspection_result', 'OK', 'OK', 10, 'ACTIVE', '入荷検品結果'),
  ('purchase.inspection_result', '一部不良', '一部不良', 20, 'ACTIVE', '入荷検品結果'),
  ('purchase.inspection_result', '要確認', '要確認', 30, 'ACTIVE', '入荷検品結果'),
  ('purchase.order_check_result', '一致', '一致', 10, 'ACTIVE', '発注書照合結果'),
  ('purchase.order_check_result', '差異あり', '差異あり', 20, 'ACTIVE', '発注書照合結果'),
  ('quote.feedback_decision', 'sample', 'サンプル確認へ進む', 10, 'ACTIVE', '概算見積回答'),
  ('quote.feedback_decision', 'change', '条件変更・再見積', 20, 'ACTIVE', '概算見積回答'),
  ('quote.feedback_decision', 'lost', '失注', 30, 'ACTIVE', '概算見積回答'),
  ('estimate.status_group', 'inProgress', '進行中', 10, 'ACTIVE', '案件一覧ステータス絞り込み'),
  ('estimate.status_group', 'estimatePending', '概算見積待ち', 20, 'ACTIVE', '案件一覧ステータス絞り込み'),
  ('estimate.status_group', 'proofing', '校正進行中', 30, 'ACTIVE', '案件一覧ステータス絞り込み'),
  ('estimate.status_group', 'finalEstimatePending', '最終見積待ち', 40, 'ACTIVE', '案件一覧ステータス絞り込み'),
  ('estimate.status_group', 'customerOrderPending', '顧客発注書待ち', 50, 'ACTIVE', '案件一覧ステータス絞り込み'),
  ('estimate.status_group', 'salesDataPending', '売上取込待ち', 60, 'ACTIVE', '案件一覧ステータス絞り込み'),
  ('sales.group', 'OEM', 'OEM', 10, 'ACTIVE', '営業グループ'),
  ('sales.group', 'NIC', 'NIC', 20, 'ACTIVE', '営業グループ'),
  ('template.sheet_role', 'cost_quantity', '原価計算', 10, 'ACTIVE', 'テンプレートシート役割'),
  ('template.sheet_role', 'helper_calculator', '補助計算', 20, 'ACTIVE', 'テンプレートシート役割'),
  ('template.sheet_role', 'quote', '見積書', 30, 'ACTIVE', 'テンプレートシート役割'),
  ('template.sheet_role', 'spec_template', '仕様書', 40, 'ACTIVE', 'テンプレートシート役割'),
  ('template.sheet_role', 'style_detail_template', '款式明細', 50, 'ACTIVE', 'テンプレートシート役割'),
  ('template.sheet_role', 'content_template', '内容物', 60, 'ACTIVE', 'テンプレートシート役割'),
  ('template.value_type', 'text', '文字', 10, 'ACTIVE', 'テンプレート値型'),
  ('template.value_type', 'number', '数値', 20, 'ACTIVE', 'テンプレート値型'),
  ('template.value_type', 'money', '金額', 30, 'ACTIVE', 'テンプレート値型'),
  ('template.value_type', 'percent', '率', 40, 'ACTIVE', 'テンプレート値型'),
  ('template.value_type', 'date', '日付', 50, 'ACTIVE', 'テンプレート値型'),
  ('template.visibility', 'PRIVATE', '非公開', 10, 'ACTIVE', 'テンプレート公開範囲'),
  ('template.visibility', 'PUBLIC', '公開', 20, 'ACTIVE', 'テンプレート公開範囲'),
  ('template.column_source', 'manual', '手入力', 10, 'ACTIVE', '列データソース'),
  ('template.column_source', 'part_material', '部材・材料マスタ', 20, 'ACTIVE', '列データソース'),
  ('template.column_source', 'formula', '計算式', 30, 'ACTIVE', '列データソース'),
  ('template.part_material_source', 'partName', '部材名', 10, 'ACTIVE', '部材・材料ソース項目'),
  ('template.part_material_source', 'materialName', '材料名', 20, 'ACTIVE', '部材・材料ソース項目'),
  ('template.part_material_source', 'size', 'サイズ', 30, 'ACTIVE', '部材・材料ソース項目'),
  ('template.part_material_source', 'print', '印刷', 40, 'ACTIVE', '部材・材料ソース項目'),
  ('template.part_material_source', 'process', '加工', 50, 'ACTIVE', '部材・材料ソース項目'),
  ('template.part_material_source', 'processor', '加工方', 60, 'ACTIVE', '部材・材料ソース項目'),
  ('template.part_material_source', 'orderQtyFormula', '発注数量式', 70, 'ACTIVE', '部材・材料ソース項目'),
  ('template.part_material_source', 'unitPrice', '単価', 80, 'ACTIVE', '部材・材料ソース項目'),
  ('delivery.document_type', '仮納品書', '仮納品書', 10, 'ACTIVE', '納品書類'),
  ('delivery.document_type', '指定仮納品書', '指定仮納品書', 20, 'ACTIVE', '納品書類'),
  ('delivery.document_type', '指定納品書', '指定納品書', 30, 'ACTIVE', '納品書類'),
  ('template.output_target_scope', '納品書', '納品書', 10, 'ACTIVE', 'テンプレート出力先')
ON DUPLICATE KEY UPDATE
  option_label = VALUES(option_label),
  sort_order = VALUES(sort_order),
  status = VALUES(status),
  remark = VALUES(remark);

UPDATE platform_supplier_prices
SET unit_price = ROUND(unit_price, 0),
    size_option_id = NULL,
    print_spec_id = NULL,
    process_id = NULL;

UPDATE platform_part_material_options
SET default_unit_price = ROUND(default_unit_price, 0)
WHERE default_unit_price IS NOT NULL;

UPDATE quote_cost_grid_template_rows
SET default_unit_price = ROUND(default_unit_price, 0)
WHERE default_unit_price IS NOT NULL;

UPDATE quote_cost_grid_template_cells
SET default_value = CAST(ROUND(CAST(default_value AS DECIMAL(18,4)), 0) AS CHAR)
WHERE value_type = 'money'
  AND default_value REGEXP '^-?[0-9]+(\\.[0-9]+)?$';
