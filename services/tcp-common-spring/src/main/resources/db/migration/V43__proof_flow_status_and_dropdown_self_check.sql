UPDATE production_proof_requests
SET status = CASE status
  WHEN '営業作成中' THEN 'PROOF_REQUEST_CREATED'
  WHEN '未依頼' THEN 'PROOF_REQUEST_CREATED'
  WHEN '制版依頼済み' THEN 'PLATEMAKING_IN_PROGRESS'
  WHEN '制版中' THEN 'PLATEMAKING_IN_PROGRESS'
  WHEN '制版処理中' THEN 'PLATEMAKING_IN_PROGRESS'
  WHEN '工場共有済み' THEN 'PROOF_SAMPLE_IN_PROGRESS'
  WHEN '工場制作中' THEN 'PROOF_SAMPLE_IN_PROGRESS'
  WHEN '校正品完成' THEN 'PROOF_SAMPLE_SHIPPED'
  WHEN '営業受入済み' THEN 'PROOF_SAMPLE_RECEIVING'
  WHEN '顧客確認中' THEN 'CUSTOMER_PROOF_CONFIRMING'
  WHEN '再校正' THEN 'REPROOF_REQUIRED'
  WHEN '完了' THEN 'PROOF_APPROVED'
  ELSE status
END
WHERE status IN (
  '営業作成中', '未依頼', '制版依頼済み', '制版中', '制版処理中',
  '工場共有済み', '工場制作中', '校正品完成', '営業受入済み',
  '顧客確認中', '再校正', '完了'
);

UPDATE core_cases
SET status = CASE status
  WHEN '営業作成中' THEN 'PROOF_REQUEST_CREATED'
  WHEN '未依頼' THEN 'PROOF_REQUEST_CREATED'
  WHEN '制版依頼済み' THEN 'PLATEMAKING_IN_PROGRESS'
  WHEN '制版中' THEN 'PLATEMAKING_IN_PROGRESS'
  WHEN '制版処理中' THEN 'PLATEMAKING_IN_PROGRESS'
  WHEN '工場共有済み' THEN 'PROOF_SAMPLE_IN_PROGRESS'
  WHEN '工場制作中' THEN 'PROOF_SAMPLE_IN_PROGRESS'
  WHEN '校正品完成' THEN 'PROOF_SAMPLE_SHIPPED'
  WHEN '営業受入済み' THEN 'PROOF_SAMPLE_RECEIVING'
  WHEN '顧客確認中' THEN 'CUSTOMER_PROOF_CONFIRMING'
  WHEN '再校正' THEN 'REPROOF_REQUIRED'
  WHEN '完了' THEN 'PROOF_APPROVED'
  ELSE status
END
WHERE status IN (
  '営業作成中', '未依頼', '制版依頼済み', '制版中', '制版処理中',
  '工場共有済み', '工場制作中', '校正品完成', '営業受入済み',
  '顧客確認中', '再校正', '完了'
);

INSERT INTO platform_dropdown_options
  (category_key, main_menu_label, sub_menu_label, page_label, field_label, option_code, option_label, sort_order, status, remark)
VALUES
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'PROOF_REQUEST_CREATED', '校正依頼作成中', 10, 'ACTIVE', '営業が校正依頼書と仕様資料を作成中'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'PLATEMAKING_IN_PROGRESS', '制版処理中', 20, 'ACTIVE', '営業から制版へ送信済み'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'PROOF_SAMPLE_IN_PROGRESS', '校正品制作中', 30, 'ACTIVE', '制版から工場へ共有済み'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼一覧', 'ステータス', 'PROOF_SAMPLE_SHIPPED', '校正品発送済み', 40, 'ACTIVE', '工場から校正品発送済み'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正品受入・仕分け', 'ステータス', 'PROOF_SAMPLE_RECEIVING', '校正品受入・顧客回答登録待ち', 50, 'ACTIVE', '営業が受入・仕分け・顧客回答を登録中'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正品受入・仕分け', 'ステータス', 'CUSTOMER_PROOF_CONFIRMING', '顧客校正確認中', 60, 'ACTIVE', '顧客が校正品を確認中'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正依頼書', 'ステータス', 'REPROOF_REQUIRED', '再校正', 70, 'ACTIVE', '仕様回答後に再校正が必要'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正品受入・仕分け', 'ステータス', 'PROOF_APPROVED', '校了', 80, 'ACTIVE', '校正品確認OK'),
  ('proof.status', '校正依頼', '校正依頼一覧', '校正品受入・仕分け', 'ステータス', 'WAITING_PLATE_RELEASE', '待下版', 90, 'ACTIVE', '校了后待下版')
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
  AND option_code IN ('営業作成中', '制版依頼済み', '制版中', '工場共有済み', '工場制作中', '校正品完成', '営業受入済み', '顧客確認中', '再校正', '完了');

INSERT INTO platform_dropdown_options
  (category_key, main_menu_label, sub_menu_label, page_label, field_label, option_code, option_label, sort_order, status, remark)
VALUES
  ('proof.yes_no', '校正依頼', '校正依頼書', '校正依頼書', '有無', 'yes', '有', 10, 'ACTIVE', '校正依頼書 有無'),
  ('proof.yes_no', '校正依頼', '校正依頼書', '校正依頼書', '有無', 'no', '無', 20, 'ACTIVE', '校正依頼書 有無'),
  ('proof.print_density', '校正依頼', '校正依頼書', '校正依頼書', '濃度', 'dark', '濃', 10, 'ACTIVE', '印刷機濃度'),
  ('proof.print_density', '校正依頼', '校正依頼書', '校正依頼書', '濃度', 'middle', '中', 20, 'ACTIVE', '印刷機濃度'),
  ('proof.print_density', '校正依頼', '校正依頼書', '校正依頼書', '濃度', 'light', '淡', 30, 'ACTIVE', '印刷機濃度'),
  ('proof.print_density', '校正依頼', '校正依頼書', '校正依頼書', '濃度', 'red_suppress', '赤み抑え', 40, 'ACTIVE', '印刷機濃度'),
  ('proof.cut_start', '校正依頼', '校正依頼書', '校正依頼書', 'CUT始点', 'customer', 'お客様作成', 10, 'ACTIVE', 'CUT始点'),
  ('proof.cut_start', '校正依頼', '校正依頼書', '校正依頼書', 'CUT始点', 'instruction', '指示あり', 20, 'ACTIVE', 'CUT始点'),
  ('proof.cut_start', '校正依頼', '校正依頼書', '校正依頼書', 'CUT始点', 'omakase', 'お任せ', 30, 'ACTIVE', 'CUT始点'),
  ('proof.white_plate_escape', '校正依頼', '校正依頼書', '校正依頼書', '白版逃げ', 'customer', 'お客様作成', 10, 'ACTIVE', '白版逃げ'),
  ('proof.white_plate_escape', '校正依頼', '校正依頼書', '校正依頼書', '白版逃げ', 'work', '作業あり', 20, 'ACTIVE', '白版逃げ'),
  ('proof.white_plate_escape', '校正依頼', '校正依頼書', '校正依頼書', '白版逃げ', 'none', '無し', 30, 'ACTIVE', '白版逃げ'),
  ('proof.white_print_count', '校正依頼', '校正依頼書', '校正依頼書', '白版印刷回数', 'none', '無し', 10, 'ACTIVE', '白版印刷回数'),
  ('proof.white_print_count', '校正依頼', '校正依頼書', '校正依頼書', '白版印刷回数', '1', '1回', 20, 'ACTIVE', '白版印刷回数'),
  ('proof.white_print_count', '校正依頼', '校正依頼書', '校正依頼書', '白版印刷回数', '2', '2回', 30, 'ACTIVE', '白版印刷回数'),
  ('proof.white_print_count', '校正依頼', '校正依頼書', '校正依頼書', '白版印刷回数', '3', '3回', 40, 'ACTIVE', '白版印刷回数'),
  ('proof.primer_plate', '校正依頼', '校正依頼書', '校正依頼書', 'プライマー版', 'all', '総柄全体', 10, 'ACTIVE', 'プライマー版'),
  ('proof.primer_plate', '校正依頼', '校正依頼書', '校正依頼書', 'プライマー版', 'under_white', '白版下', 20, 'ACTIVE', 'プライマー版'),
  ('proof.primer_plate', '校正依頼', '校正依頼書', '校正依頼書', 'プライマー版', 'other', 'その他', 30, 'ACTIVE', 'プライマー版'),
  ('proof.primer_plate', '校正依頼', '校正依頼書', '校正依頼書', 'プライマー版', 'none', '無し', 40, 'ACTIVE', 'プライマー版'),
  ('proof.print_side', '校正依頼', '校正依頼書', '校正依頼書', '刷り面', 'front', '表刷り', 10, 'ACTIVE', '刷り面'),
  ('proof.print_side', '校正依頼', '校正依頼書', '校正依頼書', '刷り面', 'back', '裏刷り', 20, 'ACTIVE', '刷り面'),
  ('proof.print_side', '校正依頼', '校正依頼書', '校正依頼書', '刷り面', 'flip', '板をひっくり返し', 30, 'ACTIVE', '刷り面'),
  ('proof.acrylic_plate_type', '校正依頼', '校正依頼書', '校正依頼書', 'アクリル板種類', 'mitsubishi_500_330', '三菱・クラレ 3mm(500mm×330mm)', 10, 'ACTIVE', 'アクリル板種類'),
  ('proof.acrylic_plate_type', '校正依頼', '校正依頼書', '校正依頼書', 'アクリル板種類', 'mitsubishi_605_440', '三菱・クラレ 3mm(605mm×440mm)', 20, 'ACTIVE', 'アクリル板種類'),
  ('proof.acrylic_plate_type', '校正依頼', '校正依頼書', '校正依頼書', 'アクリル板種類', 'china_raw_605_440', '中国板（生板）3mm(605mm×440mm)', 30, 'ACTIVE', 'アクリル板種類'),
  ('proof.acrylic_plate_type', '校正依頼', '校正依頼書', '校正依頼書', 'アクリル板種類', 'china_anchor_605_440', '中国板＋アンカー印刷 3mm(605mm×440mm)', 40, 'ACTIVE', 'アクリル板種類'),
  ('proof.acrylic_plate_type', '校正依頼', '校正依頼書', '校正依頼書', 'アクリル板種類', 'other', 'その他', 50, 'ACTIVE', 'アクリル板種類'),
  ('proof.color_adjustment', '校正依頼', '校正依頼書', '校正依頼書', '色調整', 'none', '無し', 10, 'ACTIVE', '色調整'),
  ('proof.color_adjustment', '校正依頼', '校正依頼書', '校正依頼書', '色調整', 'data_modify', 'データを修正', 20, 'ACTIVE', '色調整'),
  ('proof.color_adjustment', '校正依頼', '校正依頼書', '校正依頼書', '色調整', 'machine_setting', '印刷機の設定で調整', 30, 'ACTIVE', '色調整'),
  ('proof.stand_base', '校正依頼', '校正依頼書', '校正依頼書', 'スタンドの台座', 'old', '旧仕様', 10, 'ACTIVE', 'スタンド台座'),
  ('proof.stand_base', '校正依頼', '校正依頼書', '校正依頼書', 'スタンドの台座', 'new', '新仕様', 20, 'ACTIVE', 'スタンド台座'),
  ('proof.stand_base', '校正依頼', '校正依頼書', '校正依頼書', 'スタンドの台座', 'other', 'その他', 30, 'ACTIVE', 'スタンド台座')
ON DUPLICATE KEY UPDATE
  main_menu_label = VALUES(main_menu_label),
  sub_menu_label = VALUES(sub_menu_label),
  page_label = VALUES(page_label),
  field_label = VALUES(field_label),
  option_label = VALUES(option_label),
  sort_order = VALUES(sort_order),
  status = VALUES(status),
  remark = VALUES(remark);
