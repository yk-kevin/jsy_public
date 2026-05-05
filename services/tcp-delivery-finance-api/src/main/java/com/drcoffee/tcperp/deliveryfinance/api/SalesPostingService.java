package com.drcoffee.tcperp.deliveryfinance.api;

import com.drcoffee.tcperp.common.security.CurrentUser;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

@Service
class SalesPostingService {
  static final List<String> DETAIL_HEADERS =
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

  private static final DateTimeFormatter TEMPLATE_DATE = DateTimeFormatter.BASIC_ISO_DATE;

  private final JdbcTemplate jdbcTemplate;
  private final TransactionTemplate transactionTemplate;

  SalesPostingService(JdbcTemplate jdbcTemplate, TransactionTemplate transactionTemplate) {
    this.jdbcTemplate = jdbcTemplate;
    this.transactionTemplate = transactionTemplate;
  }

  SalesPostingDto getOrCreate(long caseId) {
    ensure(caseId);
    return get(caseId);
  }

  SalesPostingDto save(long caseId, SalesPostingInput input) {
    ensure(caseId);
    assertEditable(caseId);
    SalesPostingInput value = input == null ? new SalesPostingInput(null, null, null, null, null, null, null, null, null, null, null, null, null, null, null) : input;
    return transactionTemplate.execute(
        status -> {
          jdbcTemplate.update(
              """
              update delivery_sales_postings
              set sales_date = ?, ship_date = ?, cash_type = ?, staff_code = ?,
                  customer_code = ?, customer_name_short = ?, delivery_code = ?,
                  delivery_name_short = ?, delivery_address_id = ?, delivery_address_text = ?,
                  warehouse_code = ?, partner_no = ?,
                  transaction_type_code = ?, payment_remark = coalesce(?, payment_remark),
                  updated_at = current_timestamp
              where case_id = ?
              """,
              sqlDate(value.salesDate()),
              sqlDate(value.shipDate()),
              value.cashType(),
              value.staffCode(),
              value.customerCode(),
              value.customerNameShort(),
              value.deliveryCode(),
              value.deliveryNameShort(),
              value.deliveryAddressId(),
              value.deliveryAddressText(),
              value.warehouseCode(),
              value.partnerNo(),
              value.transactionTypeCode(),
              value.paymentRemark(),
              caseId);
          Long postingId = postingId(caseId);
          jdbcTemplate.update("delete from delivery_sales_posting_lines where sales_posting_id = ?", postingId);
          List<SalesPostingLineInput> lines = value.lines() == null ? List.of() : value.lines();
          int lineNo = 1;
          for (SalesPostingLineInput line : lines) {
            insertLine(postingId, caseId, lineNo++, line);
          }
          return get(caseId);
        });
  }

  SalesPostingDto confirmPayment(long caseId, SalesPostingPaymentInput input, CurrentUser user) {
    ensure(caseId);
    SalesPostingPaymentInput value =
        input == null ? new SalesPostingPaymentInput("CREDIT", null, null, null, null, null) : input;
    String type = normalizePaymentConfirmationType(value.paymentConfirmationType());
    if ("IMPORTED".equals(status(caseId))) {
      throw business(HttpStatus.CONFLICT, "SALES_POSTING_IMPORTED", "Sales posting is already imported");
    }
    jdbcTemplate.update(
        """
        update delivery_sales_postings
        set payment_confirmation_type = ?, payment_confirmed_date = ?,
            payment_amount = ?, payment_method = ?, payment_reference_no = ?,
            payment_confirmed_by = ?, payment_confirmed_at = current_timestamp,
            payment_remark = ?, posting_status = case when posting_status = 'DRAFT' then 'PAYMENT_CONFIRMED' else posting_status end,
            updated_at = current_timestamp
        where case_id = ?
        """,
        type,
        sqlDate(value.paymentConfirmedDate()),
        value.paymentAmount(),
        value.paymentMethod(),
        value.paymentReferenceNo(),
        user == null ? null : user.userId(),
        value.paymentRemark(),
        caseId);
    return get(caseId);
  }

  SalesPostingDto finalizePosting(long caseId, CurrentUser user) {
    ensure(caseId);
    SalesPostingDto posting = get(caseId);
    if ("UNCONFIRMED".equals(posting.paymentConfirmationType())) {
      throw business(HttpStatus.CONFLICT, "SALES_PAYMENT_OR_CREDIT_CONFIRM_REQUIRED", "Payment or credit confirmation is required");
    }
    List<String> missing = missingFields(posting);
    if (!missing.isEmpty()) {
      throw business(HttpStatus.CONFLICT, "SALES_POSTING_REQUIRED_FIELDS_MISSING", String.join(", ", missing));
    }
    jdbcTemplate.update(
        """
        update delivery_sales_postings
        set posting_status = 'FINALIZED', finalized_by = ?, finalized_at = current_timestamp,
            updated_at = current_timestamp
        where case_id = ?
        """,
        user == null ? null : user.userId(),
        caseId);
    return get(caseId);
  }

  void markExported(long caseId) {
    ensure(caseId);
    jdbcTemplate.update(
        """
        update delivery_sales_postings
        set posting_status = case when posting_status = 'IMPORTED' then posting_status else 'EXPORTED' end,
            updated_at = current_timestamp
        where case_id = ?
        """,
        caseId);
  }

  void markImported(long caseId) {
    ensure(caseId);
    jdbcTemplate.update(
        "update delivery_sales_postings set posting_status = 'IMPORTED', updated_at = current_timestamp where case_id = ?",
        caseId);
  }

  List<String> missingFields(SalesPostingDto posting) {
    Map<String, Object> detail = firstDetail(posting);
    return DETAIL_HEADERS.stream()
        .filter(header -> requiredHeader(header) && isBlank(detail.get(header)))
        .toList();
  }

  Map<String, Object> firstDetail(long caseId) {
    return firstDetail(getOrCreate(caseId));
  }

  Map<String, Object> firstDetail(SalesPostingDto posting) {
    SalesPostingLineDto line = posting.lines().isEmpty() ? null : posting.lines().get(0);
    Map<String, Object> row = new LinkedHashMap<>();
    put(row, "売上日付", formatDate(posting.salesDate()));
    put(row, "出荷日付", formatDate(posting.shipDate()));
    put(row, "現金区分", posting.cashType());
    put(row, "担当者コード", posting.staffCode());
    put(row, "得意先コード", posting.customerCode());
    put(row, "得意先略称", posting.customerNameShort());
    put(row, "納品先コード", posting.deliveryCode());
    put(row, "納品先略称", posting.deliveryNameShort());
    put(row, "出庫倉庫コード", posting.warehouseCode());
    put(row, "案件NO", posting.projectNo());
    put(row, "相手先NO", posting.partnerNo());
    put(row, "取引区分コード", posting.transactionTypeCode());
    put(row, "商品コード", line == null ? "" : line.itemCode());
    put(row, "ロットNO", line == null ? "" : line.lotNo());
    put(row, "商品名1", line == null ? "" : line.itemName1());
    put(row, "商品名2", line == null ? "" : line.itemName2());
    put(row, "荷姿区分", line == null ? "" : line.packingType());
    put(row, "入数", line == null ? "" : line.qtyPerCase());
    put(row, "ケース数", line == null ? "" : line.caseQty());
    put(row, "売上数量", line == null ? "" : line.salesQty());
    put(row, "売上単価", line == null ? "" : line.unitPrice());
    put(row, "売上金額", line == null ? "" : line.amount());
    put(row, "明細備考1", line == null ? "" : line.detailNote1());
    put(row, "明細備考2", line == null ? "" : line.detailNote2());
    put(row, "明細メモ", line == null ? "" : line.detailMemo());
    put(row, "注文NO", line == null ? "" : line.orderNo());
    put(row, "伝票備考", line == null ? "" : line.voucherNote());
    put(row, "伝票メモ", line == null ? "" : line.voucherMemo());
    put(row, "拡張項目1", line == null ? "" : line.extField1());
    put(row, "拡張項目2", line == null ? "" : line.extField2());
    return row;
  }

  List<Map<String, Object>> details(long caseId) {
    SalesPostingDto posting = getOrCreate(caseId);
    return posting.lines().stream().map(line -> detail(posting, line)).toList();
  }

  private Map<String, Object> detail(SalesPostingDto posting, SalesPostingLineDto line) {
    Map<String, Object> row = firstDetail(new SalesPostingDto(
        posting.salesPostingId(), posting.caseId(), posting.caseNo(), posting.customerName(),
        posting.customerOrderId(), posting.salesImportId(), posting.finalEstimateId(), posting.salesDate(),
        posting.shipDate(), posting.cashType(), posting.staffCode(), posting.staffName(), posting.customerCode(),
        posting.customerNameShort(), posting.deliveryCode(), posting.deliveryNameShort(), posting.deliveryAddressId(),
        posting.deliveryAddressText(), posting.warehouseCode(), posting.projectNo(), posting.partnerNo(),
        posting.transactionTypeCode(), posting.paymentConfirmationType(), posting.paymentConfirmedDate(),
        posting.paymentAmount(), posting.paymentMethod(), posting.paymentReferenceNo(), posting.paymentConfirmedAt(),
        posting.paymentRemark(), posting.postingStatus(), List.of(line)));
    return row;
  }

  private void ensure(long caseId) {
    transactionTemplate.executeWithoutResult(
        status -> {
          ensureCustomerOrder(caseId);
          ensureSalesImport(caseId);
          if (!exists("select count(*) from delivery_sales_postings where case_id = ?", caseId)) {
            DraftSource source = draftSource(caseId);
            Long postingId = insertPosting(source);
            insertLine(postingId, caseId, 1, defaultLine(source));
          } else {
            DraftSource source = draftSource(caseId);
            refreshPostingDefaults(caseId, source);
            Long postingId = postingId(caseId);
            if (!exists("select count(*) from delivery_sales_posting_lines where sales_posting_id = ?", postingId)) {
              insertLine(postingId, caseId, 1, defaultLine(source));
            }
          }
        });
  }

  private void refreshPostingDefaults(long caseId, DraftSource source) {
    jdbcTemplate.update(
        """
        update delivery_sales_postings
        set ship_date = case when ship_date is null then ? else ship_date end,
            staff_code = case when staff_code is null or staff_code = '' then ? else staff_code end,
            customer_code = case when customer_code is null or customer_code = '' then ? else customer_code end,
            customer_name_short = case when customer_name_short is null or customer_name_short = '' then ? else customer_name_short end,
            delivery_code = case when delivery_code is null or delivery_code = '' then ? else delivery_code end,
            delivery_name_short = case when delivery_name_short is null or delivery_name_short = '' then ? else delivery_name_short end,
            delivery_address_id = case when delivery_address_id is null then ? else delivery_address_id end,
            delivery_address_text = case when delivery_address_text is null or delivery_address_text = '' then ? else delivery_address_text end,
            partner_no = case when partner_no is null or partner_no = '' then ? else partner_no end,
            updated_at = current_timestamp
        where case_id = ?
          and posting_status in ('DRAFT', 'PAYMENT_CONFIRMED')
        """,
        source.massDeliveryConfirmedDate() == null ? null : Date.valueOf(source.massDeliveryConfirmedDate()),
        source.salesStaffCode(),
        source.salesCustomerCode(),
        defaultString(source.customerShortName(), source.customerName()),
        source.deliveryDestinationCode(),
        source.deliveryDestinationShortName(),
        source.deliveryAddressId(),
        source.deliveryAddressText(),
        source.orderNo(),
        caseId);
    jdbcTemplate.update(
        """
        update delivery_sales_posting_lines l
        set l.order_no = case when l.order_no is null or l.order_no = '' then ? else l.order_no end,
            l.updated_at = current_timestamp
        where l.sales_posting_id in (
          select p.sales_posting_id
          from delivery_sales_postings p
          where p.case_id = ?
            and p.posting_status in ('DRAFT', 'PAYMENT_CONFIRMED')
        )
        """,
        source.orderNo(),
        caseId);
  }

  private void ensureCustomerOrder(long caseId) {
    jdbcTemplate.update(
        """
        insert into delivery_customer_orders (case_id, final_estimate_id, received_status)
        select ?, f.final_estimate_id, '未受領'
        from quote_final_estimates f
        where f.case_id = ?
          and not exists (select 1 from delivery_customer_orders o where o.case_id = ?)
        order by f.final_estimate_id desc
        limit 1
        """,
        caseId,
        caseId,
        caseId);
  }

  private void ensureSalesImport(long caseId) {
    jdbcTemplate.update(
        """
        insert into delivery_sales_imports (case_id, customer_order_id, import_status)
        select ?, o.customer_order_id, '未取込'
        from delivery_customer_orders o
        where o.case_id = ?
          and not exists (select 1 from delivery_sales_imports s where s.case_id = ?)
        order by o.customer_order_id desc
        limit 1
        """,
        caseId,
        caseId,
        caseId);
  }

  private DraftSource draftSource(long caseId) {
    return jdbcTemplate.queryForObject(
        """
        select c.case_id, c.case_no, c.customer_name, c.product_name,
               billing.payment_type,
               coalesce(u.sales_staff_code, u.user_no, u.login_id) as sales_staff_code,
               cust.customer_code as sales_customer_code,
               coalesce(nullif(cust.customer_short_name, ''), cust.customer_name) as customer_short_name,
               coalesce(
                 (select nullif(da.address_code, '')
                  from platform_customer_addresses da
                  where da.customer_id = cust.customer_id and da.status = 'ACTIVE'
                  order by da.is_default_delivery desc, da.customer_address_id
                  limit 1),
                 concat(cust.customer_code, '-D001')
               ) as delivery_destination_code,
               coalesce(
                 (select nullif(da.address_name, '')
                  from platform_customer_addresses da
                  where da.customer_id = cust.customer_id and da.status = 'ACTIVE'
                  order by da.is_default_delivery desc, da.customer_address_id
                  limit 1),
                 nullif(cust.customer_short_name, ''),
                 cust.customer_name
               ) as delivery_destination_short_name,
               (select da.customer_address_id
                from platform_customer_addresses da
                where da.customer_id = cust.customer_id and da.status = 'ACTIVE'
                order by da.is_default_delivery desc, da.customer_address_id
                limit 1) as delivery_address_id,
               (select da.address
                from platform_customer_addresses da
                where da.customer_id = cust.customer_id and da.status = 'ACTIVE'
                order by da.is_default_delivery desc, da.customer_address_id
                limit 1) as delivery_address_text,
               o.customer_order_id, o.order_no,
               s.sales_import_id,
               q.final_estimate_id, q.final_quantity, q.unit_price, q.subtotal_amount,
               p.product_code, p.item_name1, p.item_name2, p.default_packing_type, p.qty_per_case,
               (select date(dc.confirmed_at)
                from production_delivery_document_confirmations dc
                join production_delivery_packages dp on dp.production_delivery_package_id = dc.package_id
                where dp.case_id = c.case_id
                  and dc.document_kind = 'mass'
                  and dc.status = 'CONFIRMED'
                order by dc.confirmed_at desc
                limit 1) as mass_delivery_confirmed_date,
               (select config_value from platform_system_configs where config_key = 'default_warehouse_code') as warehouse_code,
               (select config_value from platform_system_configs where config_key = 'default_transaction_type_code') as transaction_type_code
        from core_cases c
        left join platform_customers cust on cust.customer_id = c.customer_id
        left join platform_customer_billing_settings billing on billing.customer_id = cust.customer_id and billing.status = 'ACTIVE'
        left join platform_users u on u.user_id = c.sales_user_id
        left join delivery_customer_orders o on o.case_id = c.case_id
        left join delivery_sales_imports s on s.case_id = c.case_id
        left join quote_final_estimates q on q.case_id = c.case_id
        left join platform_products p
          on p.product_name = c.product_name
          or p.item_name1 = c.product_name
          or p.product_code = c.product_name
        where c.case_id = ?
        order by o.customer_order_id desc, s.sales_import_id desc, q.final_estimate_id desc
        limit 1
        """,
        this::draft,
        caseId);
  }

  private Long insertPosting(DraftSource source) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into delivery_sales_postings
                    (case_id, customer_order_id, sales_import_id, final_estimate_id,
                     sales_date, ship_date, cash_type, staff_code, customer_code,
                     customer_name_short, delivery_code, delivery_name_short, delivery_address_id,
                     delivery_address_text, warehouse_code,
                     project_no, partner_no, transaction_type_code)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          LocalDate shipDate = source.massDeliveryConfirmedDate();
          statement.setLong(1, source.caseId());
          statement.setObject(2, source.customerOrderId());
          statement.setObject(3, source.salesImportId());
          statement.setObject(4, source.finalEstimateId());
          statement.setDate(5, Date.valueOf(LocalDate.now()));
          statement.setDate(6, shipDate == null ? null : Date.valueOf(shipDate));
          statement.setString(7, cashTypeCode(source.paymentType()));
          statement.setString(8, source.salesStaffCode());
          statement.setString(9, source.salesCustomerCode());
          statement.setString(10, defaultString(source.customerShortName(), source.customerName()));
          statement.setString(11, source.deliveryDestinationCode());
          statement.setString(12, source.deliveryDestinationShortName());
          statement.setObject(13, source.deliveryAddressId());
          statement.setString(14, source.deliveryAddressText());
          statement.setString(15, source.warehouseCode());
          statement.setString(16, source.caseNo());
          statement.setString(17, source.orderNo());
          statement.setString(18, source.transactionTypeCode());
          return statement;
        },
        keyHolder);
    return keyHolder.getKey().longValue();
  }

  private SalesPostingLineInput defaultLine(DraftSource source) {
    BigDecimal quantity = source.finalQuantity() == null ? null : BigDecimal.valueOf(source.finalQuantity());
    BigDecimal amount = multiply(source.finalQuantity(), source.unitPrice());
    LocalDate shipDate = source.massDeliveryConfirmedDate();
    return new SalesPostingLineInput(
        source.productCode(),
        lotNo(shipDate == null ? LocalDate.now() : shipDate, source.caseNo()),
        defaultString(source.itemName1(), source.productName()),
        defaultString(source.itemName2(), ""),
        source.defaultPackingType(),
        source.qtyPerCase() == null ? null : BigDecimal.valueOf(source.qtyPerCase()),
        caseCount(source.finalQuantity(), source.qtyPerCase()),
        quantity,
        source.unitPrice(),
        amount == null ? source.subtotalAmount() : amount,
        "最終見積確認済み",
        "",
        "顧客発注書受領後の売上取込",
        source.orderNo(),
        "QuoteFlow生成",
        "",
        "",
        "");
  }

  private void insertLine(Long postingId, long caseId, int lineNo, SalesPostingLineInput line) {
    jdbcTemplate.update(
        """
        insert into delivery_sales_posting_lines
          (sales_posting_id, case_id, line_no, item_code, lot_no, item_name1, item_name2,
           packing_type, qty_per_case, case_qty, sales_qty, unit_price, amount,
           detail_note1, detail_note2, detail_memo, order_no, voucher_note, voucher_memo,
           ext_field1, ext_field2)
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        postingId,
        caseId,
        lineNo,
        line.itemCode(),
        line.lotNo(),
        line.itemName1(),
        line.itemName2(),
        line.packingType(),
        line.qtyPerCase(),
        line.caseQty(),
        line.salesQty(),
        line.unitPrice(),
        line.amount(),
        line.detailNote1(),
        line.detailNote2(),
        line.detailMemo(),
        line.orderNo(),
        line.voucherNote(),
        line.voucherMemo(),
        line.extField1(),
        line.extField2());
  }

  private SalesPostingDto get(long caseId) {
    SalesPostingDto posting =
        jdbcTemplate.queryForObject(
            """
            select p.sales_posting_id, p.case_id, c.case_no, c.customer_name,
                   p.customer_order_id, p.sales_import_id, p.final_estimate_id,
                   p.sales_date, p.ship_date, p.cash_type, p.staff_code,
                   coalesce(u.display_name, u.login_id, u.user_no) as staff_name,
                   p.customer_code,
                   p.customer_name_short, p.delivery_code, p.delivery_name_short,
                   p.delivery_address_id, p.delivery_address_text,
                   p.warehouse_code, p.project_no, p.partner_no, p.transaction_type_code,
                   p.payment_confirmation_type, p.payment_confirmed_date, p.payment_amount,
                   p.payment_method, p.payment_reference_no, p.payment_confirmed_at,
                   p.payment_remark, p.posting_status
            from delivery_sales_postings p
            join core_cases c on c.case_id = p.case_id
            left join platform_users u on u.user_id = c.sales_user_id
            where p.case_id = ?
            """,
            this::posting,
            caseId);
    List<SalesPostingLineDto> lines =
        jdbcTemplate.query(
            """
            select sales_posting_line_id, sales_posting_id, case_id, line_no, item_code,
                   lot_no, item_name1, item_name2, packing_type, qty_per_case, case_qty,
                   sales_qty, unit_price, amount, detail_note1, detail_note2, detail_memo,
                   order_no, voucher_note, voucher_memo, ext_field1, ext_field2
            from delivery_sales_posting_lines
            where sales_posting_id = ?
            order by line_no, sales_posting_line_id
            """,
            this::line,
            posting.salesPostingId());
    return new SalesPostingDto(
        posting.salesPostingId(),
        posting.caseId(),
        posting.caseNo(),
        posting.customerName(),
        posting.customerOrderId(),
        posting.salesImportId(),
        posting.finalEstimateId(),
        posting.salesDate(),
        posting.shipDate(),
        posting.cashType(),
        posting.staffCode(),
        posting.staffName(),
        posting.customerCode(),
        posting.customerNameShort(),
        posting.deliveryCode(),
        posting.deliveryNameShort(),
        posting.deliveryAddressId(),
        posting.deliveryAddressText(),
        posting.warehouseCode(),
        posting.projectNo(),
        posting.partnerNo(),
        posting.transactionTypeCode(),
        posting.paymentConfirmationType(),
        posting.paymentConfirmedDate(),
        posting.paymentAmount(),
        posting.paymentMethod(),
        posting.paymentReferenceNo(),
        posting.paymentConfirmedAt(),
        posting.paymentRemark(),
        posting.postingStatus(),
        lines);
  }

  private Long postingId(long caseId) {
    return jdbcTemplate.queryForObject("select sales_posting_id from delivery_sales_postings where case_id = ?", Long.class, caseId);
  }

  private String status(long caseId) {
    return jdbcTemplate.queryForObject("select posting_status from delivery_sales_postings where case_id = ?", String.class, caseId);
  }

  private void assertEditable(long caseId) {
    String status = status(caseId);
    if ("FINALIZED".equals(status) || "EXPORTED".equals(status) || "IMPORTED".equals(status)) {
      throw business(HttpStatus.CONFLICT, "SALES_POSTING_LOCKED", "Sales posting is locked");
    }
  }

  private boolean exists(String sql, Object... args) {
    Integer count = jdbcTemplate.queryForObject(sql, Integer.class, args);
    return count != null && count > 0;
  }

  private static boolean requiredHeader(String header) {
    return List.of("売上日付", "出荷日付", "得意先コード", "取引区分コード", "商品コード").contains(header);
  }

  private static boolean isBlank(Object value) {
    return value == null || String.valueOf(value).isBlank();
  }

  private static String normalizePaymentConfirmationType(String value) {
    if ("PAID".equals(value) || "CREDIT".equals(value)) {
      return value;
    }
    return "CREDIT";
  }

  private static String cashTypeCode(String value) {
    if (value == null || value.isBlank()) {
      return "2";
    }
    if ("1".equals(value) || "現金".equals(value) || "现金".equals(value) || "CASH".equalsIgnoreCase(value)) {
      return "1";
    }
    return "2";
  }

  private static Date sqlDate(String value) {
    if (value == null || value.isBlank()) {
      return null;
    }
    return Date.valueOf(LocalDate.parse(value));
  }

  private static String date(ResultSet rs, String column) throws SQLException {
    return rs.getDate(column) == null ? null : rs.getDate(column).toLocalDate().toString();
  }

  private static LocalDate localDate(ResultSet rs, String column) throws SQLException {
    return rs.getDate(column) == null ? null : rs.getDate(column).toLocalDate();
  }

  private static String timestamp(ResultSet rs, String column) throws SQLException {
    return rs.getTimestamp(column) == null ? null : rs.getTimestamp(column).toLocalDateTime().toString();
  }

  private static String formatDate(String value) {
    return value == null || value.isBlank() ? "" : LocalDate.parse(value).format(TEMPLATE_DATE);
  }

  private static String defaultString(String value, String fallback) {
    return value == null || value.isBlank() ? fallback : value;
  }

  private static BigDecimal multiply(Integer quantity, BigDecimal unitPrice) {
    if (quantity == null || unitPrice == null) {
      return null;
    }
    return unitPrice.multiply(BigDecimal.valueOf(quantity)).setScale(2, RoundingMode.HALF_UP);
  }

  private static BigDecimal caseCount(Integer quantity, Integer qtyPerCase) {
    if (quantity == null || qtyPerCase == null || qtyPerCase <= 0) {
      return null;
    }
    return BigDecimal.valueOf(quantity).divide(BigDecimal.valueOf(qtyPerCase), 2, RoundingMode.HALF_UP).stripTrailingZeros();
  }

  private static String lotNo(LocalDate date, String caseNo) {
    String tail = caseNo == null ? "" : caseNo.substring(caseNo.lastIndexOf('-') + 1);
    return "LOT-%s-%s".formatted(date.format(TEMPLATE_DATE), tail);
  }

  private static void put(Map<String, Object> row, String key, Object value) {
    row.put(key, value == null ? "" : value);
  }

  private static ResponseStatusException business(HttpStatus status, String code, String message) {
    return new ResponseStatusException(status, code + ": " + message);
  }

  private DraftSource draft(ResultSet rs, int rowNum) throws SQLException {
    return new DraftSource(
        rs.getLong("case_id"),
        rs.getString("case_no"),
        rs.getString("customer_name"),
        rs.getString("product_name"),
        rs.getString("payment_type"),
        rs.getString("sales_staff_code"),
        rs.getString("sales_customer_code"),
        rs.getString("customer_short_name"),
        rs.getString("delivery_destination_code"),
        rs.getString("delivery_destination_short_name"),
        rs.getObject("delivery_address_id", Long.class),
        rs.getString("delivery_address_text"),
        rs.getObject("customer_order_id", Long.class),
        rs.getString("order_no"),
        rs.getObject("sales_import_id", Long.class),
        rs.getObject("final_estimate_id", Long.class),
        rs.getObject("final_quantity", Integer.class),
        rs.getBigDecimal("unit_price"),
        rs.getBigDecimal("subtotal_amount"),
        rs.getString("product_code"),
        rs.getString("item_name1"),
        rs.getString("item_name2"),
        rs.getString("default_packing_type"),
        rs.getObject("qty_per_case", Integer.class),
        localDate(rs, "mass_delivery_confirmed_date"),
        rs.getString("warehouse_code"),
        rs.getString("transaction_type_code"));
  }

  private SalesPostingDto posting(ResultSet rs, int rowNum) throws SQLException {
    return new SalesPostingDto(
        rs.getLong("sales_posting_id"),
        rs.getLong("case_id"),
        rs.getString("case_no"),
        rs.getString("customer_name"),
        rs.getObject("customer_order_id", Long.class),
        rs.getObject("sales_import_id", Long.class),
        rs.getObject("final_estimate_id", Long.class),
        date(rs, "sales_date"),
        date(rs, "ship_date"),
        rs.getString("cash_type"),
        rs.getString("staff_code"),
        rs.getString("staff_name"),
        rs.getString("customer_code"),
        rs.getString("customer_name_short"),
        rs.getString("delivery_code"),
        rs.getString("delivery_name_short"),
        rs.getObject("delivery_address_id", Long.class),
        rs.getString("delivery_address_text"),
        rs.getString("warehouse_code"),
        rs.getString("project_no"),
        rs.getString("partner_no"),
        rs.getString("transaction_type_code"),
        rs.getString("payment_confirmation_type"),
        date(rs, "payment_confirmed_date"),
        rs.getBigDecimal("payment_amount"),
        rs.getString("payment_method"),
        rs.getString("payment_reference_no"),
        timestamp(rs, "payment_confirmed_at"),
        rs.getString("payment_remark"),
        rs.getString("posting_status"),
        List.of());
  }

  private SalesPostingLineDto line(ResultSet rs, int rowNum) throws SQLException {
    return new SalesPostingLineDto(
        rs.getLong("sales_posting_line_id"),
        rs.getLong("sales_posting_id"),
        rs.getLong("case_id"),
        rs.getInt("line_no"),
        rs.getString("item_code"),
        rs.getString("lot_no"),
        rs.getString("item_name1"),
        rs.getString("item_name2"),
        rs.getString("packing_type"),
        rs.getBigDecimal("qty_per_case"),
        rs.getBigDecimal("case_qty"),
        rs.getBigDecimal("sales_qty"),
        rs.getBigDecimal("unit_price"),
        rs.getBigDecimal("amount"),
        rs.getString("detail_note1"),
        rs.getString("detail_note2"),
        rs.getString("detail_memo"),
        rs.getString("order_no"),
        rs.getString("voucher_note"),
        rs.getString("voucher_memo"),
        rs.getString("ext_field1"),
        rs.getString("ext_field2"));
  }

  record DraftSource(
      long caseId,
      String caseNo,
      String customerName,
      String productName,
      String paymentType,
      String salesStaffCode,
      String salesCustomerCode,
      String customerShortName,
      String deliveryDestinationCode,
      String deliveryDestinationShortName,
      Long deliveryAddressId,
      String deliveryAddressText,
      Long customerOrderId,
      String orderNo,
      Long salesImportId,
      Long finalEstimateId,
      Integer finalQuantity,
      BigDecimal unitPrice,
      BigDecimal subtotalAmount,
      String productCode,
      String itemName1,
      String itemName2,
      String defaultPackingType,
      Integer qtyPerCase,
      LocalDate massDeliveryConfirmedDate,
      String warehouseCode,
      String transactionTypeCode) {}

  record SalesPostingInput(
      String salesDate,
      String shipDate,
      String cashType,
      String staffCode,
      String customerCode,
      String customerNameShort,
      String deliveryCode,
      String deliveryNameShort,
      Long deliveryAddressId,
      String deliveryAddressText,
      String warehouseCode,
      String partnerNo,
      String transactionTypeCode,
      String paymentRemark,
      List<SalesPostingLineInput> lines) {}

  record SalesPostingLineInput(
      String itemCode,
      String lotNo,
      String itemName1,
      String itemName2,
      String packingType,
      BigDecimal qtyPerCase,
      BigDecimal caseQty,
      BigDecimal salesQty,
      BigDecimal unitPrice,
      BigDecimal amount,
      String detailNote1,
      String detailNote2,
      String detailMemo,
      String orderNo,
      String voucherNote,
      String voucherMemo,
      String extField1,
      String extField2) {}

  record SalesPostingPaymentInput(
      String paymentConfirmationType,
      String paymentConfirmedDate,
      BigDecimal paymentAmount,
      String paymentMethod,
      String paymentReferenceNo,
      String paymentRemark) {}

  record SalesPostingDto(
      long salesPostingId,
      long caseId,
      String caseNo,
      String customerName,
      Long customerOrderId,
      Long salesImportId,
      Long finalEstimateId,
      String salesDate,
      String shipDate,
      String cashType,
      String staffCode,
      String staffName,
      String customerCode,
      String customerNameShort,
      String deliveryCode,
      String deliveryNameShort,
      Long deliveryAddressId,
      String deliveryAddressText,
      String warehouseCode,
      String projectNo,
      String partnerNo,
      String transactionTypeCode,
      String paymentConfirmationType,
      String paymentConfirmedDate,
      BigDecimal paymentAmount,
      String paymentMethod,
      String paymentReferenceNo,
      String paymentConfirmedAt,
      String paymentRemark,
      String postingStatus,
      List<SalesPostingLineDto> lines) {}

  record SalesPostingLineDto(
      long salesPostingLineId,
      long salesPostingId,
      long caseId,
      int lineNo,
      String itemCode,
      String lotNo,
      String itemName1,
      String itemName2,
      String packingType,
      BigDecimal qtyPerCase,
      BigDecimal caseQty,
      BigDecimal salesQty,
      BigDecimal unitPrice,
      BigDecimal amount,
      String detailNote1,
      String detailNote2,
      String detailMemo,
      String orderNo,
      String voucherNote,
      String voucherMemo,
      String extField1,
      String extField2) {}
}
