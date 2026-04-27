package com.drcoffee.tcperp.deliveryfinance.api;

import com.drcoffee.tcperp.common.security.CurrentUser;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/sales-imports")
class SalesImportExportController {
  private static final DateTimeFormatter TEMPLATE_DATE = DateTimeFormatter.BASIC_ISO_DATE;
  private static final List<String> DETAIL_HEADERS =
      List.of(
          "売上日付",
          "出荷日付",
          "現金区分",
          "担当者コード",
          "得意先コード",
          "得意先略称",
          "納品先コード",
          "納品先略称",
          "出庫倉庫コード",
          "案件NO",
          "相手先NO",
          "取引区分コード",
          "商品コード",
          "ロットNO",
          "商品名1",
          "商品名2",
          "荷姿区分",
          "入数",
          "ケース数",
          "売上数量",
          "売上単価",
          "売上金額",
          "明細備考1",
          "明細備考2",
          "明細メモ",
          "注文NO",
          "伝票備考",
          "伝票メモ",
          "拡張項目1",
          "拡張項目2");

  private final JdbcTemplate jdbcTemplate;

  SalesImportExportController(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  @GetMapping("/{caseId}/preview")
  SalesImportPreviewDto preview(
      @PathVariable("caseId") long caseId,
      @RequestParam(value = "salesDate", required = false) String salesDate) {
    SalesPreviewContext context = salesPreviewContext(caseId);
    LocalDate accountingDate = parseDate(salesDate);
    LocalDate shippingDate =
        context.shippedStatusDate() == null ? context.purchaseShippedDate() : context.shippedStatusDate();
    BigDecimal expectedAmount = multiply(context.finalQuantity(), context.unitPrice());
    boolean amountValid =
        expectedAmount != null
            && context.subtotalAmount() != null
            && context.subtotalAmount().compareTo(expectedAmount) == 0;

    List<SalesImportCheckDto> checks = new ArrayList<>();
    addCheck(
        checks,
        "顧客発注書受領済み",
        "受領済み".equals(context.customerOrderStatus()),
        defaultString(context.customerOrderStatus(), "未受領"));
    addCheck(checks, "得意先コード存在", hasText(context.salesCustomerCode()), defaultString(context.salesCustomerCode(), "未設定"));
    addCheck(checks, "商品コード存在", hasText(context.productCode()), defaultString(context.productCode(), "未設定"));
    addCheck(checks, "出庫倉庫コード存在", hasText(context.warehouseCode()), defaultString(context.warehouseCode(), "未設定"));
    addCheck(
        checks,
        "取引区分コード存在",
        hasText(context.transactionTypeCode()),
        defaultString(context.transactionTypeCode(), "未設定"));
    addCheck(checks, "出荷日付存在", shippingDate != null, shippingDate == null ? "未設定" : formatDate(shippingDate));
    addCheck(
        checks,
        "売上数量存在",
        context.finalQuantity() != null && context.finalQuantity() > 0,
        context.finalQuantity() == null ? "未設定" : context.finalQuantity().toString());
    addCheck(
        checks,
        "売上単価存在",
        context.unitPrice() != null && context.unitPrice().compareTo(BigDecimal.ZERO) > 0,
        context.unitPrice() == null ? "未設定" : context.unitPrice().toPlainString());
    addCheck(
        checks,
        "売上金額 = 売上数量 × 売上単価",
        amountValid,
        amountValid
            ? expectedAmount.toPlainString()
            : "見積金額 %s / 計算金額 %s"
                .formatted(
                    context.subtotalAmount() == null ? "未設定" : context.subtotalAmount().toPlainString(),
                    expectedAmount == null ? "未計算" : expectedAmount.toPlainString()));

    List<String> missingFields =
        checks.stream().filter(check -> !check.ok()).map(SalesImportCheckDto::label).toList();
    Map<String, Object> detail = detail(accountingDate, shippingDate, context, expectedAmount);
    return new SalesImportPreviewDto(DETAIL_HEADERS, checks, missingFields, detail, amountValid);
  }

  @GetMapping("/{caseId}/exports")
  List<SalesExportHistoryDto> exports(@PathVariable("caseId") long caseId) {
    return jdbcTemplate.query(
        """
        select export_history_id, case_id, customer_order_id, sales_import_id, file_name,
               file_url, export_type, export_status, amount, tax_amount, total_amount,
               exported_by, exported_at, aladdin_import_status, aladdin_voucher_no, remark
        from sales_export_history
        where case_id = ?
        order by export_history_id desc
        """,
        this::history,
        caseId);
  }

  @PostMapping("/{caseId}/exports")
  SalesExportHistoryDto create(
      @PathVariable("caseId") long caseId,
      @RequestBody SalesExportHistoryInput input,
      CurrentUser user) {
    SalesContext context = salesContext(caseId);
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into sales_export_history
                    (case_id, customer_order_id, sales_import_id, file_name, file_url,
                     export_type, export_status, amount, tax_amount, total_amount,
                     exported_by, aladdin_import_status, aladdin_voucher_no, remark)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setLong(1, caseId);
          statement.setObject(2, context.customerOrderId());
          statement.setObject(3, context.salesImportId());
          statement.setString(4, input.fileName());
          statement.setString(5, input.fileUrl());
          statement.setString(6, defaultString(input.exportType(), "sales_excel"));
          statement.setString(7, defaultString(input.exportStatus(), "出力済み"));
          statement.setBigDecimal(8, coalesce(input.amount(), context.amount()));
          statement.setBigDecimal(9, coalesce(input.taxAmount(), context.taxAmount()));
          statement.setBigDecimal(10, coalesce(input.totalAmount(), context.totalAmount()));
          statement.setObject(11, user == null ? null : user.userId());
          statement.setString(12, defaultString(input.aladdinImportStatus(), context.aladdinImportStatus()));
          statement.setString(13, defaultString(input.aladdinVoucherNo(), context.aladdinVoucherNo()));
          statement.setString(14, input.remark());
          return statement;
        },
        keyHolder);
    return get(keyHolder.getKey().longValue());
  }

  private SalesExportHistoryDto get(long exportHistoryId) {
    return jdbcTemplate.queryForObject(
        """
        select export_history_id, case_id, customer_order_id, sales_import_id, file_name,
               file_url, export_type, export_status, amount, tax_amount, total_amount,
               exported_by, exported_at, aladdin_import_status, aladdin_voucher_no, remark
        from sales_export_history
        where export_history_id = ?
        """,
        this::history,
        exportHistoryId);
  }

  private SalesContext salesContext(long caseId) {
    return jdbcTemplate.queryForObject(
        """
        select o.customer_order_id, s.sales_import_id, q.subtotal_amount, q.tax_amount, q.total_amount,
               s.import_status, s.sales_voucher_no
        from delivery_sales_imports s
        left join delivery_customer_orders o on o.customer_order_id = s.customer_order_id
        left join quote_final_estimates q on q.final_estimate_id = o.final_estimate_id
        where s.case_id = ?
        order by s.sales_import_id desc
        limit 1
        """,
        (rs, rowNum) ->
            new SalesContext(
                rs.getObject("customer_order_id", Long.class),
                rs.getObject("sales_import_id", Long.class),
                rs.getBigDecimal("subtotal_amount"),
                rs.getBigDecimal("tax_amount"),
                rs.getBigDecimal("total_amount"),
                rs.getString("import_status"),
                rs.getString("sales_voucher_no")),
        caseId);
  }

  private SalesPreviewContext salesPreviewContext(long caseId) {
    return jdbcTemplate.queryForObject(
        """
        select c.case_id, c.case_no, c.customer_name, c.product_name,
               cust.payment_type, cust.sales_person_code, cust.sales_customer_code,
               cust.customer_short_name, cust.delivery_destination_code,
               cust.delivery_destination_short_name,
               o.order_no, o.received_status,
               q.final_quantity, q.unit_price, q.subtotal_amount,
               p.product_code, p.item_name1, p.item_name2, p.default_packing_type, p.qty_per_case,
               r.shipped_date,
               (select date(h.operated_at)
                from production_status_history h
                where h.case_id = c.case_id and h.to_status = '出荷済み'
                order by h.operated_at desc
                limit 1) as shipped_status_date,
               (select config_value from platform_system_configs where config_key = 'default_warehouse_code') as warehouse_code,
               (select config_value from platform_system_configs where config_key = 'default_transaction_type_code') as transaction_type_code
        from core_cases c
        left join platform_customers cust on cust.customer_id = c.customer_id
        left join delivery_customer_orders o on o.case_id = c.case_id
        left join quote_final_estimates q on q.case_id = c.case_id
        left join platform_products p on p.product_name = c.product_name
        left join delivery_purchase_receivings r on r.case_id = c.case_id
        where c.case_id = ?
        order by o.customer_order_id desc, q.final_estimate_id desc, r.purchase_receiving_id desc
        limit 1
        """,
        (rs, rowNum) ->
            new SalesPreviewContext(
                rs.getLong("case_id"),
                rs.getString("case_no"),
                rs.getString("customer_name"),
                rs.getString("product_name"),
                rs.getString("payment_type"),
                rs.getString("sales_person_code"),
                rs.getString("sales_customer_code"),
                rs.getString("customer_short_name"),
                rs.getString("delivery_destination_code"),
                rs.getString("delivery_destination_short_name"),
                rs.getString("order_no"),
                rs.getString("received_status"),
                rs.getObject("final_quantity", Integer.class),
                rs.getBigDecimal("unit_price"),
                rs.getBigDecimal("subtotal_amount"),
                rs.getString("product_code"),
                rs.getString("item_name1"),
                rs.getString("item_name2"),
                rs.getString("default_packing_type"),
                rs.getObject("qty_per_case", Integer.class),
                date(rs, "shipped_date"),
                date(rs, "shipped_status_date"),
                rs.getString("warehouse_code"),
                rs.getString("transaction_type_code")),
        caseId);
  }

  private Map<String, Object> detail(
      LocalDate accountingDate,
      LocalDate shippingDate,
      SalesPreviewContext context,
      BigDecimal salesAmount) {
    Map<String, Object> row = new LinkedHashMap<>();
    put(row, "売上日付", formatDate(accountingDate));
    put(row, "出荷日付", shippingDate == null ? "" : formatDate(shippingDate));
    put(row, "現金区分", defaultString(context.paymentType(), "掛け"));
    put(row, "担当者コード", defaultString(context.salesPersonCode(), ""));
    put(row, "得意先コード", defaultString(context.salesCustomerCode(), ""));
    put(row, "得意先略称", defaultString(context.customerShortName(), context.customerName()));
    put(row, "納品先コード", defaultString(context.deliveryDestinationCode(), ""));
    put(row, "納品先略称", defaultString(context.deliveryDestinationShortName(), ""));
    put(row, "出庫倉庫コード", defaultString(context.warehouseCode(), ""));
    put(row, "案件NO", context.caseNo());
    put(row, "相手先NO", defaultString(context.orderNo(), ""));
    put(row, "取引区分コード", defaultString(context.transactionTypeCode(), ""));
    put(row, "商品コード", defaultString(context.productCode(), ""));
    put(row, "ロットNO", lotNo(shippingDate == null ? accountingDate : shippingDate, context.caseNo()));
    put(row, "商品名1", defaultString(context.itemName1(), context.productName()));
    put(row, "商品名2", defaultString(context.itemName2(), ""));
    put(row, "荷姿区分", defaultString(context.defaultPackingType(), ""));
    put(row, "入数", context.qtyPerCase() == null ? "" : context.qtyPerCase());
    put(row, "ケース数", caseCount(context.finalQuantity(), context.qtyPerCase()));
    put(row, "売上数量", context.finalQuantity() == null ? "" : context.finalQuantity());
    put(row, "売上単価", context.unitPrice() == null ? "" : context.unitPrice());
    put(row, "売上金額", salesAmount == null ? "" : salesAmount);
    put(row, "明細備考1", "最終見積確認済み");
    put(row, "明細備考2", "");
    put(row, "明細メモ", "顧客発注書受領後の売上取込");
    put(row, "注文NO", defaultString(context.orderNo(), ""));
    put(row, "伝票備考", "QuoteFlow生成");
    put(row, "伝票メモ", "");
    put(row, "拡張項目1", "");
    put(row, "拡張項目2", "");
    return row;
  }

  private static void addCheck(List<SalesImportCheckDto> checks, String label, boolean ok, String detail) {
    checks.add(new SalesImportCheckDto(key(label), label, ok, detail));
  }

  private SalesExportHistoryDto history(ResultSet rs, int rowNum) throws SQLException {
    return new SalesExportHistoryDto(
        rs.getLong("export_history_id"),
        rs.getLong("case_id"),
        rs.getObject("customer_order_id", Long.class),
        rs.getObject("sales_import_id", Long.class),
        rs.getString("file_name"),
        rs.getString("file_url"),
        rs.getString("export_type"),
        rs.getString("export_status"),
        rs.getBigDecimal("amount"),
        rs.getBigDecimal("tax_amount"),
        rs.getBigDecimal("total_amount"),
        rs.getObject("exported_by", Long.class),
        rs.getTimestamp("exported_at") == null ? null : rs.getTimestamp("exported_at").toLocalDateTime().toString(),
        rs.getString("aladdin_import_status"),
        rs.getString("aladdin_voucher_no"),
        rs.getString("remark"));
  }

  private static BigDecimal coalesce(BigDecimal value, BigDecimal fallback) {
    return value == null ? fallback : value;
  }

  private static String defaultString(String value, String fallback) {
    return value == null || value.isBlank() ? fallback : value;
  }

  private static boolean hasText(String value) {
    return value != null && !value.isBlank();
  }

  private static LocalDate parseDate(String value) {
    if (value == null || value.isBlank()) {
      return LocalDate.now();
    }
    return LocalDate.parse(value);
  }

  private static String formatDate(LocalDate value) {
    return value.format(TEMPLATE_DATE);
  }

  private static LocalDate date(ResultSet rs, String column) throws SQLException {
    return rs.getDate(column) == null ? null : rs.getDate(column).toLocalDate();
  }

  private static BigDecimal multiply(Integer quantity, BigDecimal unitPrice) {
    if (quantity == null || unitPrice == null) {
      return null;
    }
    return unitPrice.multiply(BigDecimal.valueOf(quantity)).setScale(2, RoundingMode.HALF_UP);
  }

  private static Object caseCount(Integer quantity, Integer qtyPerCase) {
    if (quantity == null || qtyPerCase == null || qtyPerCase <= 0) {
      return "";
    }
    BigDecimal count =
        BigDecimal.valueOf(quantity).divide(BigDecimal.valueOf(qtyPerCase), 2, RoundingMode.HALF_UP).stripTrailingZeros();
    return count.scale() <= 0 ? count.intValue() : count;
  }

  private static String lotNo(LocalDate date, String caseNo) {
    String tail = caseNo == null ? "" : caseNo.substring(caseNo.lastIndexOf('-') + 1);
    return "LOT-%s-%s".formatted(formatDate(date), tail);
  }

  private static String key(String label) {
    return label.replace(" ", "-").replace("=", "eq");
  }

  private static void put(Map<String, Object> row, String key, Object value) {
    row.put(key, value == null ? "" : value);
  }

  record SalesContext(
      Long customerOrderId,
      Long salesImportId,
      BigDecimal amount,
      BigDecimal taxAmount,
      BigDecimal totalAmount,
      String aladdinImportStatus,
      String aladdinVoucherNo) {}

  record SalesPreviewContext(
      long caseId,
      String caseNo,
      String customerName,
      String productName,
      String paymentType,
      String salesPersonCode,
      String salesCustomerCode,
      String customerShortName,
      String deliveryDestinationCode,
      String deliveryDestinationShortName,
      String orderNo,
      String customerOrderStatus,
      Integer finalQuantity,
      BigDecimal unitPrice,
      BigDecimal subtotalAmount,
      String productCode,
      String itemName1,
      String itemName2,
      String defaultPackingType,
      Integer qtyPerCase,
      LocalDate purchaseShippedDate,
      LocalDate shippedStatusDate,
      String warehouseCode,
      String transactionTypeCode) {}

  record SalesImportCheckDto(String key, String label, boolean ok, String detail) {}

  record SalesImportPreviewDto(
      List<String> headers,
      List<SalesImportCheckDto> checks,
      List<String> missingFields,
      Map<String, Object> detail,
      boolean amountValid) {}

  record SalesExportHistoryInput(
      String fileName,
      String fileUrl,
      String exportType,
      String exportStatus,
      BigDecimal amount,
      BigDecimal taxAmount,
      BigDecimal totalAmount,
      String aladdinImportStatus,
      String aladdinVoucherNo,
      String remark) {}

  record SalesExportHistoryDto(
      long exportHistoryId,
      long caseId,
      Long customerOrderId,
      Long salesImportId,
      String fileName,
      String fileUrl,
      String exportType,
      String exportStatus,
      BigDecimal amount,
      BigDecimal taxAmount,
      BigDecimal totalAmount,
      Long exportedBy,
      String exportedAt,
      String aladdinImportStatus,
      String aladdinVoucherNo,
      String remark) {}
}
