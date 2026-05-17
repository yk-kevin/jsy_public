INSERT INTO platform_dropdown_options
  (category_key, option_code, option_label, sort_order, status, remark)
VALUES
  ('production.purchase.stage', 'productionContact', '下版・生産連絡', 10, 'ACTIVE', '下版・生産・仕入一覧ステータス絞り込み'),
  ('production.purchase.stage', 'productionInProgress', '生産中', 20, 'ACTIVE', '下版・生産・仕入一覧ステータス絞り込み'),
  ('production.purchase.stage', 'productionCompleted', '生産完了', 30, 'ACTIVE', '下版・生産・仕入一覧ステータス絞り込み'),
  ('production.purchase.stage', 'finalQuote', '最終見積', 40, 'ACTIVE', '下版・生産・仕入一覧ステータス絞り込み'),
  ('production.purchase.stage', 'posted', '計上済み', 50, 'ACTIVE', '下版・生産・仕入一覧ステータス絞り込み')
ON DUPLICATE KEY UPDATE
  option_label = VALUES(option_label),
  sort_order = VALUES(sort_order),
  status = VALUES(status),
  remark = VALUES(remark);
