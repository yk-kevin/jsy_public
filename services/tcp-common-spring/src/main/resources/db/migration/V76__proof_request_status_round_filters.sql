INSERT INTO platform_dropdown_options
  (category_key, main_menu_label, sub_menu_label, page_label, field_label, option_code, option_label, sort_order, status, remark)
VALUES
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'PROOF_REQUEST_CREATED', '校正依頼作成中', 10, 'ACTIVE', '営業が校正依頼書、仕様明細、顧客支給資料を入力中'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'PLATEMAKING_IN_PROGRESS', '制版処理中', 20, 'ACTIVE', '営業から制版へ依頼後、制版側が資料を補足'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'PROOF_SAMPLE_IN_PROGRESS', '工場校正品作成中', 30, 'ACTIVE', '工場共有後、工場が校正品を作成して発送を登録'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'PROOF_SAMPLE_RECEIVING', '校正品回答登録中', 40, 'ACTIVE', '営業が受入、仕分け、顧客送付、顧客回答を登録'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'REPROOF_REQUIRED', '再校正が必要', 50, 'ACTIVE', '今回の校正で再作成対象があり、次回校正を作成可能'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'PROOF_APPROVED', '校了済み', 60, 'ACTIVE', '今回の校正がすべてOKとなり、校正工程が完了')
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
  ('proof.round_group', '校正依頼', '校正依頼一覧', '校正依頼一覧', '校正回数', 'FIRST_PROOF', '初回校正', 10, 'ACTIVE', 'round_no = 1'),
  ('proof.round_group', '校正依頼', '校正依頼一覧', '校正依頼一覧', '校正回数', 'REPROOF', '再校正', 20, 'ACTIVE', 'round_no >= 2')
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
