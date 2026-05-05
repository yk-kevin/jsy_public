INSERT INTO platform_dropdown_options
  (category_key, main_menu_label, sub_menu_label, page_label, field_label, option_code, option_label, sort_order, status, remark)
VALUES
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'PROOF_REQUEST_CREATED', '打样请求准备中', 10, 'ACTIVE', '营业填写校正依頼书、样式明细、客户资料'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'PLATEMAKING_IN_PROGRESS', '制版处理中', 20, 'ACTIVE', '营业送制版后，制版补充资料'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'PROOF_SAMPLE_IN_PROGRESS', '工厂打样中', 30, 'ACTIVE', '共享工厂后，工厂制作样品并登记发货'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'PROOF_SAMPLE_RECEIVING', '样品反馈登记中', 40, 'ACTIVE', '营业接收、分发、寄送样品并登记客户反馈'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'REPROOF_REQUIRED', '需再打样', 50, 'ACTIVE', '当前轮存在重做样式，允许创建下一轮'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'PROOF_APPROVED', '打样已确认', 60, 'ACTIVE', '当前轮全部样式 OK，打样侧结束')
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
SET status = 'INACTIVE'
WHERE category_key = 'proof.status'
  AND option_code NOT IN (
    'PROOF_REQUEST_CREATED',
    'PLATEMAKING_IN_PROGRESS',
    'PROOF_SAMPLE_IN_PROGRESS',
    'PROOF_SAMPLE_RECEIVING',
    'REPROOF_REQUIRED',
    'PROOF_APPROVED'
  );

INSERT INTO platform_dropdown_options
  (category_key, main_menu_label, sub_menu_label, page_label, field_label, option_code, option_label, sort_order, status, remark)
VALUES
  ('proof.round_group', '校正依頼', '校正依頼一覧', '校正依頼一覧', '打样轮次', 'FIRST_PROOF', '首轮打样', 10, 'ACTIVE', 'round_no = 1'),
  ('proof.round_group', '校正依頼', '校正依頼一覧', '校正依頼一覧', '打样轮次', 'REPROOF', '再打样', 20, 'ACTIVE', 'round_no >= 2')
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
SET status = 'INACTIVE'
WHERE category_key = 'proof.round';
