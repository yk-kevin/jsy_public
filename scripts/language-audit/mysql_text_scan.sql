SET SESSION group_concat_max_len = 1048576;

SET @tcp_erp_lang_audit_chars =
  CONVERT(UNHEX('E4B8BAE58F91E8AF81E6A0B7E68081E98089E9A1B9E8BF9BE99480E99499E8B4A5E4BB8EE58AA1E9A1BEE688B7E8AEA4E7A1AEE9A286E9A688E7AD9BE8BF81E58F98E5B9BFE5AE9EE7BB8FE8BF99E4BBACE58A9EE8AFA5E8AFB7E8BE93E5889BE588A0EFBC8CEFBC9B') USING utf8mb4);
SET @tcp_erp_lang_audit_pattern = CONCAT('[', @tcp_erp_lang_audit_chars, ']');
SET @tcp_erp_lang_audit_pattern = CONCAT(
  @tcp_erp_lang_audit_pattern,
  '|客户|报价|反馈|生产|文件|资料|上传|设计|关闭|登记|数据|规格|金额|单价|预览|部门|联系人|邮箱|审批|详细|尺寸|订购|交货|最终|状态|字段|输入|下拉|菜单|密码|登录|部件|成本|量产|张|楼层|正文|单|顧客的|営業主管|下版/生産|职位|制造|送付先谁|交貨先|スタイル别|替换|包装示意|未命名|标题|框|原始資料|修订|初始|姓名|住所名称'
);

SELECT GROUP_CONCAT(
  CONCAT(
    'SELECT ',
    QUOTE(TABLE_NAME),
    ' AS table_name, ',
    QUOTE(COLUMN_NAME),
    ' AS column_name, COUNT(*) AS hits FROM `',
    REPLACE(TABLE_NAME, '`', '``'),
    '` WHERE `',
    REPLACE(COLUMN_NAME, '`', '``'),
    '` REGEXP ',
    QUOTE(@tcp_erp_lang_audit_pattern),
    ' HAVING hits > 0'
  )
  SEPARATOR ' UNION ALL '
) INTO @tcp_erp_lang_audit_sql
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND DATA_TYPE IN ('char', 'varchar', 'tinytext', 'text', 'mediumtext', 'longtext')
  AND TABLE_NAME <> 'flyway_schema_history';

SET @tcp_erp_lang_audit_sql = COALESCE(
  @tcp_erp_lang_audit_sql,
  'SELECT NULL AS table_name, NULL AS column_name, 0 AS hits WHERE 1 = 0'
);

PREPARE tcp_erp_lang_audit_stmt FROM @tcp_erp_lang_audit_sql;
EXECUTE tcp_erp_lang_audit_stmt;
DEALLOCATE PREPARE tcp_erp_lang_audit_stmt;

SELECT GROUP_CONCAT(
  CONCAT(
    'SELECT ',
    QUOTE(TABLE_NAME),
    ' AS table_name, ',
    QUOTE(COLUMN_NAME),
    ' AS column_name, COUNT(*) AS hits FROM `',
    REPLACE(TABLE_NAME, '`', '``'),
    '` WHERE `',
    REPLACE(COLUMN_NAME, '`', '``'),
    '` IS NOT NULL AND HEX(`',
    REPLACE(COLUMN_NAME, '`', '``'),
    '`) LIKE ',
    QUOTE('%E697A0%'),
    ' HAVING hits > 0'
  )
  SEPARATOR ' UNION ALL '
) INTO @tcp_erp_lang_audit_simplified_none_sql
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND DATA_TYPE IN ('char', 'varchar', 'tinytext', 'text', 'mediumtext', 'longtext')
  AND TABLE_NAME <> 'flyway_schema_history';

SET @tcp_erp_lang_audit_simplified_none_sql = COALESCE(
  @tcp_erp_lang_audit_simplified_none_sql,
  'SELECT NULL AS table_name, NULL AS column_name, 0 AS hits WHERE 1 = 0'
);

PREPARE tcp_erp_lang_audit_simplified_none_stmt FROM @tcp_erp_lang_audit_simplified_none_sql;
EXECUTE tcp_erp_lang_audit_simplified_none_stmt;
DEALLOCATE PREPARE tcp_erp_lang_audit_simplified_none_stmt;
