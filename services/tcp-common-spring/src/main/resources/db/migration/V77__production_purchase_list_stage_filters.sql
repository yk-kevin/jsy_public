INSERT INTO platform_dropdown_options
  (category_key, option_code, option_label, sort_order, status, remark)
VALUES
  ('production.purchase.stage', 'productionContact', '下版/生产联络', 10, 'ACTIVE', '下版・生産・仕入一覧状态筛选'),
  ('production.purchase.stage', 'productionInProgress', '生产中', 20, 'ACTIVE', '下版・生産・仕入一覧状态筛选'),
  ('production.purchase.stage', 'productionCompleted', '生産完了', 30, 'ACTIVE', '下版・生産・仕入一覧状态筛选'),
  ('production.purchase.stage', 'finalQuote', '最终报价', 40, 'ACTIVE', '下版・生産・仕入一覧状态筛选'),
  ('production.purchase.stage', 'posted', '入账', 50, 'ACTIVE', '下版・生産・仕入一覧状态筛选')
ON DUPLICATE KEY UPDATE
  option_label = VALUES(option_label),
  sort_order = VALUES(sort_order),
  status = VALUES(status),
  remark = VALUES(remark);
