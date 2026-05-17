-- MySQL-only deployment SQL. Keep this script in the release package and run it after Flyway migrations.
SET SESSION group_concat_max_len = 1048576;

SET @tcp_erp_lang_audit_chars =
  CONVERT(UNHEX('E4B8BAE58F91E8AF81E6A0B7E68081E98089E9A1B9E8BF9BE99480E99499E8B4A5E4BB8EE58AA1E9A1BEE688B7E8AEA4E7A1AEE9A286E9A688E7AD9BE8BF81E58F98E5B9BFE5AE9EE7BB8FE8BF99E4BBACE58A9EE8AFA5E8AFB7E8BE93E5889BE588A0EFBC8CEFBC9B') USING utf8mb4);
SET @tcp_erp_lang_audit_pattern = CONCAT('[', @tcp_erp_lang_audit_chars, ']');
SET @tcp_erp_lang_audit_pattern = CONCAT(
  @tcp_erp_lang_audit_pattern,
  '|客户|报价|反馈|生产|文件|资料|上传|设计|关闭|登记|数据|规格|金额|单价|预览|部门|联系人|邮箱|审批|详细|尺寸|订购|交货|最终|状态|字段|输入|下拉|菜单|密码|登录|部件|成本|量产|张|楼层|正文|单|顧客的|営業主管|下版/生産|职位|制造|送付先谁|交貨先|スタイル别|替换|包装示意|未命名|标题|框|原始資料|修订|初始|姓名|住所名称'
);

SET @tcp_erp_lang_s01 = CONVERT(UNHEX('E8AEA2E8B4ADE4B9A6E58685E5AEB9E4B88EE69C80E7BB88E7949FE4BAA7E8B584E69699E58C85E4B880E887B4') USING utf8mb4);
SET @tcp_erp_lang_s02 = CONVERT(UNHEX('E4BB8EE983A8E4BBB6E69D90E69699E9BB98E8AEA4E58AA0E5B7A5E696B9E8BF81E7A7BB') USING utf8mb4);
SET @tcp_erp_lang_s03 = CONVERT(UNHEX('E5AEA2E688B7204D617374657220E887AAE58AA8E5B8A6E585A5') USING utf8mb4);
SET @tcp_erp_lang_s04 = CONVERT(UNHEX('E7BB99E5AEA2E688B7E79A84E68AA5E4BBB7E4B9A6') USING utf8mb4);
SET @tcp_erp_lang_s05 = CONVERT(UNHEX('E7ACACE4BA8CE8BDAEE68AA5E4BBB7E695B0E9878F') USING utf8mb4);
SET @tcp_erp_lang_s06 = CONVERT(UNHEX('E7ACACE4B880E8BDAEE5B7A5E58E82E799BBE8AEB0') USING utf8mb4);
SET @tcp_erp_lang_s07 = CONVERT(UNHEX('E4B88BE789882FE7949FE4BAA7E88194E7BB9C') USING utf8mb4);
SET @tcp_erp_lang_s08 = CONVERT(UNHEX('E588B6E78988E8AEBEE8AEA1E8B584E69699') USING utf8mb4);
SET @tcp_erp_lang_s09 = CONVERT(UNHEX('E5AEA2E688B7E6A0B7E69CACE8B584E69699') USING utf8mb4);
SET @tcp_erp_lang_s10 = CONVERT(UNHEX('E5AEA2E688B7E99C80E6B182') USING utf8mb4);
SET @tcp_erp_lang_s11 = CONVERT(UNHEX('E6ADA3E5BC8FE7949FE4BAA7') USING utf8mb4);
SET @tcp_erp_lang_s12 = CONVERT(UNHEX('E5A49AE8A18CE8BE93E585A5') USING utf8mb4);
SET @tcp_erp_lang_s13 = CONVERT(UNHEX('E79BB4E5B19EE4B8BBE7AEA1') USING utf8mb4);
SET @tcp_erp_lang_s14 = CONVERT(UNHEX('E8BE93E585A5E6A186') USING utf8mb4);
SET @tcp_erp_lang_s15 = CONVERT(UNHEX('E69BB4E696B0E5908E') USING utf8mb4);
SET @tcp_erp_lang_s16 = CONVERT(UNHEX('E58C85E8A385E59BBE') USING utf8mb4);
SET @tcp_erp_lang_s17 = CONVERT(UNHEX('E8AEA2E8B4ADE4B9A6') USING utf8mb4);
SET @tcp_erp_lang_s18 = CONVERT(UNHEX('E5BC8FE6A0B7E4B9A6') USING utf8mb4);
SET @tcp_erp_lang_s19 = CONVERT(UNHEX('E88194E7B3BBE4BABA') USING utf8mb4);
SET @tcp_erp_lang_s20 = CONVERT(UNHEX('E69C80E7BB88') USING utf8mb4);
SET @tcp_erp_lang_s21 = CONVERT(UNHEX('E9A1BEE5AEA2') USING utf8mb4);
SET @tcp_erp_lang_s22 = CONVERT(UNHEX('E5AEA2E688B7') USING utf8mb4);
SET @tcp_erp_lang_s23 = CONVERT(UNHEX('E68AA5E4BBB7') USING utf8mb4);
SET @tcp_erp_lang_s24 = CONVERT(UNHEX('E982AEE4BBB6') USING utf8mb4);
SET @tcp_erp_lang_s25 = CONVERT(UNHEX('E7BABFE4B88B') USING utf8mb4);
SET @tcp_erp_lang_s26 = CONVERT(UNHEX('E890A5E4B89A') USING utf8mb4);
SET @tcp_erp_lang_s27 = CONVERT(UNHEX('E58F91E8B4A7') USING utf8mb4);
SET @tcp_erp_lang_s28 = CONVERT(UNHEX('E8AFA6E68385') USING utf8mb4);
SET @tcp_erp_lang_s29 = CONVERT(UNHEX('E997A8E688B7') USING utf8mb4);
SET @tcp_erp_lang_s30 = CONVERT(UNHEX('E5BD93E5898D') USING utf8mb4);
SET @tcp_erp_lang_s31 = CONVERT(UNHEX('E587ADE8AF81') USING utf8mb4);
SET @tcp_erp_lang_s32 = CONVERT(UNHEX('E692A4E99480') USING utf8mb4);
SET @tcp_erp_lang_s33 = CONVERT(UNHEX('E68EA8E8BF9B') USING utf8mb4);
SET @tcp_erp_lang_s34 = CONVERT(UNHEX('E59D87E4B8BA') USING utf8mb4);
SET @tcp_erp_lang_s35 = CONVERT(UNHEX('E58F8DE9A688') USING utf8mb4);
SET @tcp_erp_lang_s36 = CONVERT(UNHEX('E7A1AEE8AEA4') USING utf8mb4);
SET @tcp_erp_lang_s37 = CONVERT(UNHEX('E8BE93E587BA') USING utf8mb4);
SET @tcp_erp_lang_s38 = CONVERT(UNHEX('E98089E9A1B9') USING utf8mb4);
SET @tcp_erp_lang_s39 = CONVERT(UNHEX('E688AAE59BBE') USING utf8mb4);
SET @tcp_erp_lang_s40 = CONVERT(UNHEX('E5908DE5AD97') USING utf8mb4);
SET @tcp_erp_lang_s41 = CONVERT(UNHEX('E69CACE8BDAE') USING utf8mb4);
SET @tcp_erp_lang_s42 = CONVERT(UNHEX('E8BF9BE585A5') USING utf8mb4);
SET @tcp_erp_lang_s43 = CONVERT(UNHEX('E6A0B7E5BC8F') USING utf8mb4);
SET @tcp_erp_lang_s44 = CONVERT(UNHEX('E6A0B7E59381') USING utf8mb4);
SET @tcp_erp_lang_s45 = CONVERT(UNHEX('E6A0B7E69CAC') USING utf8mb4);
SET @tcp_erp_lang_s46 = CONVERT(UNHEX('E79599E6A0B7') USING utf8mb4);
SET @tcp_erp_lang_s47 = CONVERT(UNHEX('E9878FE4BAA7') USING utf8mb4);
SET @tcp_erp_lang_s48 = CONVERT(UNHEX('E69D90E8B4A8') USING utf8mb4);
SET @tcp_erp_lang_s49 = CONVERT(UNHEX('E9A696E8BDAE') USING utf8mb4);
SET @tcp_erp_lang_s50 = CONVERT(UNHEX('E7949FE4BAA7') USING utf8mb4);
SET @tcp_erp_lang_s51 = CONVERT(UNHEX('E5B7A5E58E82') USING utf8mb4);
SET @tcp_erp_lang_s52 = CONVERT(UNHEX('E8AFB7E6B182') USING utf8mb4);
SET @tcp_erp_lang_s53 = CONVERT(UNHEX('E58786E5A487') USING utf8mb4);
SET @tcp_erp_lang_s54 = CONVERT(UNHEX('E5889BE5BBBA') USING utf8mb4);
SET @tcp_erp_lang_s55 = CONVERT(UNHEX('E68F90E4BAA4') USING utf8mb4);
SET @tcp_erp_lang_s56 = CONVERT(UNHEX('E9AA8CE8AF81') USING utf8mb4);
SET @tcp_erp_lang_s57 = CONVERT(UNHEX('E6B58BE8AF95') USING utf8mb4);
SET @tcp_erp_lang_s58 = CONVERT(UNHEX('E68993E6A0B7') USING utf8mb4);
SET @tcp_erp_lang_s59 = CONVERT(UNHEX('E983A8E4BBB6') USING utf8mb4);
SET @tcp_erp_lang_s60 = CONVERT(UNHEX('E79C9FE5AE9E') USING utf8mb4);
SET @tcp_erp_lang_s61 = CONVERT(UNHEX('E8A784E6A0BC') USING utf8mb4);
SET @tcp_erp_lang_s62 = CONVERT(UNHEX('E5BD95E585A5') USING utf8mb4);
SET @tcp_erp_lang_s63 = CONVERT(UNHEX('E78AB6E68081') USING utf8mb4);
SET @tcp_erp_lang_s64 = CONVERT(UNHEX('E5908EE7ABAF') USING utf8mb4);
SET @tcp_erp_lang_s65 = CONVERT(UNHEX('E4BAA4E8B4A7') USING utf8mb4);
SET @tcp_erp_lang_s66 = CONVERT(UNHEX('E88194E7BB9C') USING utf8mb4);
SET @tcp_erp_lang_s67 = CONVERT(UNHEX('E8BF81E7A7BB') USING utf8mb4);
SET @tcp_erp_lang_s68 = CONVERT(UNHEX('E58F98E69BB4') USING utf8mb4);
SET @tcp_erp_lang_s69 = CONVERT(UNHEX('E99499E8AFAF') USING utf8mb4);
SET @tcp_erp_lang_s70 = CONVERT(UNHEX('E588A0E999A4') USING utf8mb4);
SET @tcp_erp_lang_s71 = CONVERT(UNHEX('E5AEA1E6A0B8') USING utf8mb4);
SET @tcp_erp_lang_s72 = CONVERT(UNHEX('E9A1B5E99DA2') USING utf8mb4);
SET @tcp_erp_lang_s73 = CONVERT(UNHEX('E88F9CE58D95') USING utf8mb4);
SET @tcp_erp_lang_s74 = CONVERT(UNHEX('E5AD97E6AEB5') USING utf8mb4);
SET @tcp_erp_lang_s75 = CONVERT(UNHEX('E8A1A8E58D95') USING utf8mb4);
SET @tcp_erp_lang_s76 = CONVERT(UNHEX('E8A1A8E6A0BC') USING utf8mb4);
SET @tcp_erp_lang_s77 = CONVERT(UNHEX('E58D95E58FB7') USING utf8mb4);
SET @tcp_erp_lang_s78 = CONVERT(UNHEX('E59CB0E59D80') USING utf8mb4);
SET @tcp_erp_lang_s79 = CONVERT(UNHEX('E694AFE4BB98') USING utf8mb4);
SET @tcp_erp_lang_s80 = CONVERT(UNHEX('E9BB98E8AEA4') USING utf8mb4);
SET @tcp_erp_lang_s81 = CONVERT(UNHEX('E98089E68BA9') USING utf8mb4);
SET @tcp_erp_lang_s82 = CONVERT(UNHEX('E69687E4BBB6') USING utf8mb4);
SET @tcp_erp_lang_s83 = CONVERT(UNHEX('E695B0E68DAE') USING utf8mb4);
SET @tcp_erp_lang_s84 = CONVERT(UNHEX('E8B584E69699') USING utf8mb4);
SET @tcp_erp_lang_s85 = CONVERT(UNHEX('E58E9FE59BA0') USING utf8mb4);
SET @tcp_erp_lang_s86 = CONVERT(UNHEX('E5A487E6B3A8') USING utf8mb4);
SET @tcp_erp_lang_s87 = CONVERT(UNHEX('E4BB93E5BA93') USING utf8mb4);
SET @tcp_erp_lang_s88 = CONVERT(UNHEX('E59381E9A1B9') USING utf8mb4);
SET @tcp_erp_lang_s89 = CONVERT(UNHEX('E99C80E6B182') USING utf8mb4);
SET @tcp_erp_lang_s90 = CONVERT(UNHEX('E5BA94E8AFA5') USING utf8mb4);
SET @tcp_erp_lang_s91 = CONVERT(UNHEX('E7BB84') USING utf8mb4);
SET @tcp_erp_lang_s92 = CONVERT(UNHEX('E8AFB7') USING utf8mb4);
SET @tcp_erp_lang_s93 = CONVERT(UNHEX('E4BB8E') USING utf8mb4);
SET @tcp_erp_lang_s94 = CONVERT(UNHEX('E79A84') USING utf8mb4);
SET @tcp_erp_lang_s95 = CONVERT(UNHEX('E4B9A6') USING utf8mb4);
SET @tcp_erp_lang_s96 = CONVERT(UNHEX('E59BBE') USING utf8mb4);
SET @tcp_erp_lang_s97 = CONVERT(UNHEX('E4B8BA') USING utf8mb4);
SET @tcp_erp_lang_s98 = CONVERT(UNHEX('E4B88E') USING utf8mb4);
SET @tcp_erp_lang_s99 = CONVERT(UNHEX('EFBC8C') USING utf8mb4);
SET @tcp_erp_lang_s100 = CONVERT(UNHEX('EFBC9B') USING utf8mb4);
SET @tcp_erp_lang_s101 = CONVERT(UNHEX('E8BF9BE585A5E6ADA3E5BC8FE7949FE4BAA7') USING utf8mb4);
SET @tcp_erp_lang_s102 = CONVERT(UNHEX('E8BF9BE585A5E8A784E6A0BCE5BD95E585A5') USING utf8mb4);
SET @tcp_erp_lang_s103 = CONVERT(UNHEX('E8BF9BE585A5E4B88BE789882FE7949FE4BAA7E88194E7BB9C') USING utf8mb4);
SET @tcp_erp_lang_s104 = CONVERT(UNHEX('E8BF9BE585A5E5A3B2E4B88AE8A888E4B88AE383BBE585A5E98791E7A2BAE8AA8D') USING utf8mb4);
SET @tcp_erp_lang_s105 = CONVERT(UNHEX('E8BF9BE585A5E6A0A1E6ADA3E4BE9DE9A0BC') USING utf8mb4);
SET @tcp_erp_lang_s106 = CONVERT(UNHEX('E382B5E383B3E38397E383ABE58886E58F91E983A8E997A8') USING utf8mb4);
SET @tcp_erp_lang_s107 = CONVERT(UNHEX('E382B5E383B3E38397E383ABE58685E983A8E58886E58F91E983A8E997A8') USING utf8mb4);
SET @tcp_erp_lang_s108 = CONVERT(UNHEX('E596B6E6A5ADE68EA5E694B6E38081E58886E58F91E38081E5AF84E98081E382B5E383B3E38397E383ABE5B9B6E799BBE8AEB0E9A1A7E5AEA2E38395E382A3E383BCE38389E38390E38383E382AF') USING utf8mb4);
SET @tcp_erp_lang_s109 = CONVERT(UNHEX('E4B88BE78988E383BBE7949FE794A3E383BBE4BB95E585A5E4B880E8A6A7E382B9E38386E383BCE382BFE382B9E7AD9BE98089') USING utf8mb4);
SET @tcp_erp_lang_s110 = CONVERT(UNHEX('E9A1A7E5AEA2E382AAE38395E383A9E382A4E383B3E4BB98E6ACBEE7A2BAE8AA8DE38082E794B1E4B88BE78988E383BBE7949FE794A3E980A3E7B5A1E5908CE6ADA5E381AEE69C80E7B582E8A68BE7A98DE7949FE68890E8AEA2E58D95E69BB8E58F91E8A18C') USING utf8mb4);
SET @tcp_erp_lang_s111 = CONVERT(UNHEX('E58886E58F91') USING utf8mb4);
SET @tcp_erp_lang_s112 = CONVERT(UNHEX('E983A8E997A8') USING utf8mb4);
SET @tcp_erp_lang_s113 = CONVERT(UNHEX('E68EA5E694B6') USING utf8mb4);
SET @tcp_erp_lang_s114 = CONVERT(UNHEX('E5AF84E98081') USING utf8mb4);
SET @tcp_erp_lang_s115 = CONVERT(UNHEX('E5B9B6E799BBE8AEB0') USING utf8mb4);
SET @tcp_erp_lang_s116 = CONVERT(UNHEX('E5B9B6') USING utf8mb4);
SET @tcp_erp_lang_s117 = CONVERT(UNHEX('E7AD9BE98089') USING utf8mb4);
SET @tcp_erp_lang_s118 = CONVERT(UNHEX('E4BB98E6ACBE') USING utf8mb4);
SET @tcp_erp_lang_s119 = CONVERT(UNHEX('E8AEA2E58D95E69BB8E58F91E8A18C') USING utf8mb4);
SET @tcp_erp_lang_s120 = CONVERT(UNHEX('E8AEA2E58D95') USING utf8mb4);
SET @tcp_erp_lang_s121 = CONVERT(UNHEX('E58F91E8A18C') USING utf8mb4);
SET @tcp_erp_lang_s122 = CONVERT(UNHEX('E5908CE6ADA5') USING utf8mb4);
SET @tcp_erp_lang_s123 = CONVERT(UNHEX('E794B1') USING utf8mb4);

SET @tcp_erp_lang_expr = '@@COL@@';
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s106, ', QUOTE('サンプル配布部門'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s107, ', QUOTE('サンプル社内配布部門'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s108, ', QUOTE('営業が受入、配布、顧客へのサンプル発送と顧客フィードバックを登録中'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s109, ', QUOTE('下版・生産・仕入一覧ステータスフィルター'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s110, ', QUOTE('顧客のオフライン入金確認。下版・生産連絡から同期された最終見積により発注書を発行。'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s111, ', QUOTE('配布'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s112, ', QUOTE('部門'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s113, ', QUOTE('受入'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s114, ', QUOTE('発送'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s115, ', QUOTE('し、登録'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s116, ', QUOTE('し'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s117, ', QUOTE('フィルター'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s118, ', QUOTE('入金'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s119, ', QUOTE('発注書発行'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s120, ', QUOTE('発注'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s121, ', QUOTE('発行'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s122, ', QUOTE('同期'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s123, ', QUOTE('から'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s101, ', QUOTE('正式生産へ進む'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s102, ', QUOTE('仕様入力へ進む'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s103, ', QUOTE('下版・生産連絡へ進む'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s104, ', QUOTE('売上計上・入金確認へ進む'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s105, ', QUOTE('校正依頼へ進む'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s01, ', QUOTE('発注書内容は最終生産資料パッケージと一致しています'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s02, ', QUOTE('部材・材料マスタの既定加工先から移行'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s03, ', QUOTE('顧客マスタから自動反映'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s04, ', QUOTE('顧客向け見積書'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s05, ', QUOTE('第2回見積数量'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s06, ', QUOTE('第1回工場登録'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s07, ', QUOTE('下版・生産連絡'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s08, ', QUOTE('制版設計資料'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s09, ', QUOTE('顧客サンプル資料'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s10, ', QUOTE('顧客要望'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s11, ', QUOTE('正式生産'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s12, ', QUOTE('複数行入力'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s13, ', QUOTE('直属上長'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s14, ', QUOTE('入力欄'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s15, ', QUOTE('更新後'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s16, ', QUOTE('包装図'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s17, ', QUOTE('発注書'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s18, ', QUOTE('仕様書'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s19, ', QUOTE('担当者'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s20, ', QUOTE('最終'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s21, ', QUOTE('顧客'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s22, ', QUOTE('顧客'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s23, ', QUOTE('見積'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s24, ', QUOTE('メール'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s25, ', QUOTE('オフライン'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s26, ', QUOTE('営業'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s27, ', QUOTE('発送'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s28, ', QUOTE('詳細'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s29, ', QUOTE('ポータル'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s30, ', QUOTE('現在'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s31, ', QUOTE('入金参照'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s32, ', QUOTE('キャンセル'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s33, ', QUOTE('進行'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s34, ', QUOTE('すべて'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s35, ', QUOTE('フィードバック'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s36, ', QUOTE('確認'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s37, ', QUOTE('出力'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s38, ', QUOTE('選択肢'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s39, ', QUOTE('スクリーンショット'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s40, ', QUOTE('名称'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s41, ', QUOTE('今回'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s42, ', QUOTE('へ進む'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s43, ', QUOTE('スタイル'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s44, ', QUOTE('サンプル'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s45, ', QUOTE('サンプル'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s46, ', QUOTE('保管サンプル'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s47, ', QUOTE('量産'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s48, ', QUOTE('材質'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s49, ', QUOTE('初回'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s50, ', QUOTE('生産'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s51, ', QUOTE('工場'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s52, ', QUOTE('依頼'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s53, ', QUOTE('準備'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s54, ', QUOTE('作成'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s55, ', QUOTE('提出'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s56, ', QUOTE('検証'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s57, ', QUOTE('テスト'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s58, ', QUOTE('校正'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s59, ', QUOTE('部材'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s60, ', QUOTE('実データ'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s61, ', QUOTE('仕様'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s62, ', QUOTE('入力'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s63, ', QUOTE('ステータス'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s64, ', QUOTE('サーバー'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s65, ', QUOTE('納品'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s66, ', QUOTE('連絡'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s67, ', QUOTE('移行'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s68, ', QUOTE('変更'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s69, ', QUOTE('エラー'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s70, ', QUOTE('削除'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s71, ', QUOTE('承認'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s72, ', QUOTE('画面'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s73, ', QUOTE('メニュー'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s74, ', QUOTE('項目'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s75, ', QUOTE('フォーム'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s76, ', QUOTE('テーブル'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s77, ', QUOTE('管理番号'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s78, ', QUOTE('住所'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s79, ', QUOTE('支払'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s80, ', QUOTE('既定'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s81, ', QUOTE('選択'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s82, ', QUOTE('ファイル'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s83, ', QUOTE('データ'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s84, ', QUOTE('資料'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s85, ', QUOTE('理由'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s86, ', QUOTE('備考'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s87, ', QUOTE('倉庫'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s88, ', QUOTE('品目'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s89, ', QUOTE('要望'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s90, ', QUOTE('必要'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s91, ', QUOTE('グループ'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s92, ', QUOTE('してください'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s93, ', QUOTE('から'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s94, ', QUOTE('の'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s95, ', QUOTE('書'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s96, ', QUOTE('図'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s97, ', QUOTE('として'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s98, ', QUOTE('と'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s99, ', QUOTE('、'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', @tcp_erp_lang_s100, ', QUOTE('。'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('量产交货单'), ', ', QUOTE('量産納品書'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('量産納品单'), ', ', QUOTE('量産納品書'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('サンプル納品单'), ', ', QUOTE('サンプル納品書'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('单个包装'), ', ', QUOTE('個別包装'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('顧客的納品住所'), ', ', QUOTE('顧客納品住所'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('成本模板列设计中の显式単価来源項目'), ', ', QUOTE('原価テンプレート列設計における明示的な単価参照項目'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('営業主管'), ', ', QUOTE('営業責任者'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('下版/生産/仕入'), ', ', QUOTE('下版・生産・仕入'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('职位'), ', ', QUOTE('役職'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('制造'), ', ', QUOTE('製造担当'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('送付先谁'), ', ', QUOTE('送付先種別'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('交貨先'), ', ', QUOTE('納品先'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('スタイル别'), ', ', QUOTE('スタイル別'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('替换包装示意图'), ', ', QUOTE('包装図を差し替え'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('包装示意图'), ', ', QUOTE('包装図'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('未命名スタイル'), ', ', QUOTE('未設定スタイル'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('标题'), ', ', QUOTE('タイトル'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('アップロード框'), ', ', QUOTE('アップロード枠'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('原始資料'), ', ', QUOTE('原稿資料'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('修订履歴'), ', ', QUOTE('修正履歴'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('初始担当者'), ', ', QUOTE('初期担当者'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('初始受領住所'), ', ', QUOTE('初期納品先住所'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('担当者姓名'), ', ', QUOTE('担当者名'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('住所名称'), ', ', QUOTE('住所名'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('成本计算模板'), ', ', QUOTE('原価計算テンプレート'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('部件交期'), ', ', QUOTE('部材納期'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('サンプル设计稿'), ', ', QUOTE('サンプルデザイン稿'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('成本单价'), ', ', QUOTE('単価'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('订购数量'), ', ', QUOTE('発注数量'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('部件/材料来源字段'), ', ', QUOTE('部材・材料ソース項目'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('上传'), ', ', QUOTE('アップロード'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('文档'), ', ', QUOTE('ファイル'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('设计'), ', ', QUOTE('デザイン'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('显式'), ', ', QUOTE('明示的な'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('来源'), ', ', QUOTE('参照'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('部件'), ', ', QUOTE('部材'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('尺寸'), ', ', QUOTE('寸法'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('张'), ', ', QUOTE('件'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('楼层'), ', ', QUOTE('フロア'), ')');
SET @tcp_erp_lang_expr = CONCAT('REPLACE(', @tcp_erp_lang_expr, ', ', QUOTE('正文'), ', ', QUOTE('本文'), ')');

DROP PROCEDURE IF EXISTS tcp_erp_demo_language_backfill;
DELIMITER //
CREATE PROCEDURE tcp_erp_demo_language_backfill()
BEGIN
  DECLARE done INT DEFAULT FALSE;
  DECLARE table_name_value VARCHAR(64);
  DECLARE column_name_value VARCHAR(64);
  DECLARE text_columns CURSOR FOR
    SELECT TABLE_NAME, COLUMN_NAME
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND DATA_TYPE IN ('char', 'varchar', 'tinytext', 'text', 'mediumtext', 'longtext')
      AND TABLE_NAME <> 'flyway_schema_history';
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

  OPEN text_columns;
  read_loop: LOOP
    FETCH text_columns INTO table_name_value, column_name_value;
    IF done THEN
      LEAVE read_loop;
    END IF;

    SET @tcp_erp_lang_column_ref = CONCAT('`', REPLACE(column_name_value, '`', '``'), '`');
    SET @tcp_erp_lang_update_sql = CONCAT(
      'UPDATE `', REPLACE(table_name_value, '`', '``'), '` SET ',
      @tcp_erp_lang_column_ref,
      ' = CASE WHEN ', @tcp_erp_lang_column_ref, ' IS NULL THEN NULL ELSE ',
      REPLACE(@tcp_erp_lang_expr, '@@COL@@', @tcp_erp_lang_column_ref),
      ' END WHERE ', @tcp_erp_lang_column_ref, ' REGEXP ',
      QUOTE(@tcp_erp_lang_audit_pattern)
    );
    PREPARE tcp_erp_lang_update_stmt FROM @tcp_erp_lang_update_sql;
    EXECUTE tcp_erp_lang_update_stmt;
    DEALLOCATE PREPARE tcp_erp_lang_update_stmt;
  END LOOP;
  CLOSE text_columns;
END//
DELIMITER ;

CALL tcp_erp_demo_language_backfill();
DROP PROCEDURE IF EXISTS tcp_erp_demo_language_backfill;

DROP PROCEDURE IF EXISTS tcp_erp_demo_language_backfill_simplified_none;
DELIMITER //
CREATE PROCEDURE tcp_erp_demo_language_backfill_simplified_none()
BEGIN
  DECLARE done BOOLEAN DEFAULT FALSE;
  DECLARE table_name_value VARCHAR(128);
  DECLARE column_name_value VARCHAR(128);

  DECLARE text_columns CURSOR FOR
    SELECT TABLE_NAME, COLUMN_NAME
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND DATA_TYPE IN ('char', 'varchar', 'tinytext', 'text', 'mediumtext', 'longtext')
      AND TABLE_NAME <> 'flyway_schema_history';
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

  SET @tcp_erp_lang_simplified_none = CONVERT(UNHEX('E697A0') USING utf8mb4);
  SET @tcp_erp_lang_japanese_none = CONVERT(UNHEX('E381AAE38197') USING utf8mb4);

  OPEN text_columns;
  read_loop: LOOP
    FETCH text_columns INTO table_name_value, column_name_value;
    IF done THEN
      LEAVE read_loop;
    END IF;

    SET @tcp_erp_lang_column_ref = CONCAT('`', REPLACE(column_name_value, '`', '``'), '`');
    SET @tcp_erp_lang_update_sql = CONCAT(
      'UPDATE `', REPLACE(table_name_value, '`', '``'), '` SET ',
      @tcp_erp_lang_column_ref,
      ' = REPLACE(', @tcp_erp_lang_column_ref, ', ',
      QUOTE(@tcp_erp_lang_simplified_none),
      ', ',
      QUOTE(@tcp_erp_lang_japanese_none),
      ') WHERE ', @tcp_erp_lang_column_ref, ' IS NOT NULL AND HEX(',
      @tcp_erp_lang_column_ref,
      ') LIKE ',
      QUOTE('%E697A0%')
    );
    PREPARE tcp_erp_lang_update_stmt FROM @tcp_erp_lang_update_sql;
    EXECUTE tcp_erp_lang_update_stmt;
    DEALLOCATE PREPARE tcp_erp_lang_update_stmt;
  END LOOP;
  CLOSE text_columns;
END//
DELIMITER ;

CALL tcp_erp_demo_language_backfill_simplified_none();
DROP PROCEDURE IF EXISTS tcp_erp_demo_language_backfill_simplified_none;

UPDATE delivery_purchase_order_confirmations
SET difference_note = CONVERT(UNHEX('E5B7AEE795B0E381AAE38197') USING utf8mb4)
WHERE HEX(difference_note) IN ('E697A0E5B7AEE5BC82', 'E381AAE38197E5B7AEE5BC82');

UPDATE platform_customers
SET remark = CONVERT(UNHEX('E381AAE38197') USING utf8mb4)
WHERE HEX(remark) IN ('E697A0', 'C3A3C281C2AAC3A3C281E28094');

UPDATE business_files
SET remark = 'サーバー生成売上取込ファイル'
WHERE remark LIKE '%売上取込ファイル%';

UPDATE platform_roles
SET role_name = '営業責任者',
    description = REPLACE(description, '営業主管', '営業責任者')
WHERE role_code = 'SALES_MANAGER';

UPDATE quote_cost_grid_template_columns
SET label = CASE label
    WHEN '部件' THEN '部材'
    WHEN '部件交期' THEN '部材納期'
    WHEN '尺寸' THEN '寸法'
    WHEN '成本单价' THEN '単価'
    WHEN '订购数量' THEN '発注数量'
    ELSE label
  END
WHERE label IN ('部件', '部件交期', '尺寸', '成本单价', '订购数量');

UPDATE production_delivery_document_confirmations
SET document_title = REPLACE(document_title, '量产交货单', '量産納品書')
WHERE document_title LIKE '%量产交货单%';

UPDATE production_delivery_document_confirmations
SET document_title = REPLACE(REPLACE(document_title, '量産納品单', '量産納品書'), 'サンプル納品单', 'サンプル納品書')
WHERE document_title LIKE '%納品单%';

UPDATE production_proof_supplied_materials
SET detail_text = REPLACE(detail_text, '单个包装', '個別包装')
WHERE detail_text LIKE '%单个包装%';

UPDATE core_case_status_history
SET reason = 'サンプルOK・下版待ち'
WHERE reason LIKE '%OK%' AND reason LIKE '%下版%';

UPDATE core_case_status_history
SET reason = 'スタイルフィードバック: 全スタイルOK'
WHERE reason LIKE 'スタイル%' AND reason LIKE '%OK%';

UPDATE core_business_activities
SET action_text = '工場生産・発送完了'
WHERE action_text LIKE '工場生産%' AND action_text LIKE '%完了';

UPDATE core_business_activities
SET action_text = 'スタイルフィードバック: 再校正あり'
WHERE action_text LIKE 'スタイル%' AND action_text LIKE '%再校正%';
