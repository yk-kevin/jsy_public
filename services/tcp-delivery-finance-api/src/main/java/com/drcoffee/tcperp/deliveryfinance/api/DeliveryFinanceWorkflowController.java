package com.drcoffee.tcperp.deliveryfinance.api;

import com.drcoffee.tcperp.common.security.CurrentUser;
import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Set;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/delivery-finance/v1")
class DeliveryFinanceWorkflowController {
  private static final Set<String> CUSTOMER_ORDER_RECEIVED_STATUSES =
      Set.of("未受領", "受領済", "後日提出予定", "不要");

  private final JdbcTemplate jdbcTemplate;
  private final SalesPostingService salesPostingService;

  DeliveryFinanceWorkflowController(JdbcTemplate jdbcTemplate, SalesPostingService salesPostingService) {
    this.jdbcTemplate = jdbcTemplate;
    this.salesPostingService = salesPostingService;
  }

  @GetMapping("/purchases/{caseId}/receiving")
  PurchaseReceivingDto purchaseReceiving(@PathVariable("caseId") long caseId) {
    return jdbcTemplate.queryForObject(
        """
        select r.purchase_receiving_id, r.case_id, coalesce(rc.factory_name, f.factory_name) as factory_name, r.shipped_date,
               r.received_date, r.received_quantity, r.inspection_result,
               r.purchase_order_checked, r.final_checked, r.status,
               i.voucher_no, i.import_status, i.imported_at,
               coalesce(rc.confirmation_type, 'RECEIVING') as confirmation_type,
               rc.confirmed_date, rc.confirmed_quantity, rc.remark as confirmation_remark,
               poc.purchase_order_file_id, poc.quantity_matched, poc.amount_matched,
               poc.difference_note, poc.confirmed_at as purchase_order_confirmed_at,
               poc.status as purchase_order_confirmation_status
        from delivery_purchase_receivings r
        left join platform_factories f on f.factory_id = r.factory_id
        left join delivery_purchase_imports i on i.purchase_receiving_id = r.purchase_receiving_id
        left join delivery_receiving_confirmations rc on rc.case_id = r.case_id
        left join delivery_purchase_order_confirmations poc on poc.case_id = r.case_id
        where r.case_id = ?
        order by r.purchase_receiving_id desc
        limit 1
        """,
        this::purchase,
        caseId);
  }

  @PostMapping("/purchases/{caseId}/receiving")
  PurchaseReceivingDto savePurchaseReceiving(
      @PathVariable("caseId") long caseId,
      @RequestBody(required = false) ReceivingConfirmationInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    ReceivingConfirmationInput value = input == null ? new ReceivingConfirmationInput(null, null, null, null, null, null, null) : input;
    String confirmationType = defaultString(value.confirmationType(), defaultConfirmationType(caseId));
    String savedStatus = "DIRECT_DELIVERY".equals(confirmationType) ? "直送確認済み" : "入荷済み";
    jdbcTemplate.update(
        """
        update delivery_purchase_receivings
        set shipped_date = coalesce(?, shipped_date),
            received_date = coalesce(?, received_date),
            received_quantity = coalesce(?, received_quantity),
            inspection_result = coalesce(?, inspection_result),
            status = ?, updated_at = current_timestamp
        where case_id = ?
        """,
        sqlDate(value.shippedDate()),
        sqlDate(value.confirmedDate()),
        value.confirmedQuantity(),
        value.inspectionResult(),
        savedStatus,
        caseId);
    upsertReceivingConfirmation(caseId, confirmationType, value, user);
    updateProductionInstructionStatus(caseId, "RECEIVED", savedStatus, user);
    updateCaseStatus(caseId, "WAITING_PURCHASE_POSTING", savedStatus);
    return purchaseReceiving(caseId);
  }

  @PostMapping("/purchases/{caseId}/purchase-order-final-confirmation")
  PurchaseReceivingDto confirmPurchaseOrder(
      @PathVariable("caseId") long caseId,
      @RequestBody PurchaseOrderConfirmationInput input,
      CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    if (input.purchaseOrderFileId() == null && !Boolean.TRUE.equals(input.purchaseOrderUploaded())) {
      throw business(HttpStatus.BAD_REQUEST, "PURCHASE_ORDER_FILE_REQUIRED", "発注書ファイルを入力してください。");
    }
    if (!Boolean.TRUE.equals(input.quantityMatched()) || !Boolean.TRUE.equals(input.amountMatched())) {
      if (input.differenceNote() == null || input.differenceNote().isBlank()) {
        throw business(HttpStatus.BAD_REQUEST, "PURCHASE_ORDER_DIFFERENCE_NOTE_REQUIRED", "差額理由を入力してください。");
      }
    }
    if (exists("select count(*) from delivery_purchase_order_confirmations where case_id = ?", caseId)) {
      jdbcTemplate.update(
          """
          update delivery_purchase_order_confirmations
          set purchase_order_file_id = ?, purchase_order_uploaded = ?, quantity_matched = ?,
              amount_matched = ?, difference_note = ?, remark = ?, confirmed_by = ?,
              confirmed_at = current_timestamp, status = 'CONFIRMED'
          where case_id = ?
          """,
          input.purchaseOrderFileId(),
          Boolean.TRUE.equals(input.purchaseOrderUploaded()) || input.purchaseOrderFileId() != null,
          Boolean.TRUE.equals(input.quantityMatched()),
          Boolean.TRUE.equals(input.amountMatched()),
          input.differenceNote(),
          input.remark(),
          user == null ? null : user.userId(),
          caseId);
    } else {
      jdbcTemplate.update(
          """
          insert into delivery_purchase_order_confirmations
            (case_id, purchase_order_file_id, purchase_order_uploaded, quantity_matched,
             amount_matched, difference_note, remark, confirmed_by, confirmed_at, status)
          values (?, ?, ?, ?, ?, ?, ?, ?, current_timestamp, 'CONFIRMED')
          """,
          caseId,
          input.purchaseOrderFileId(),
          Boolean.TRUE.equals(input.purchaseOrderUploaded()) || input.purchaseOrderFileId() != null,
          Boolean.TRUE.equals(input.quantityMatched()),
          Boolean.TRUE.equals(input.amountMatched()),
          input.differenceNote(),
          input.remark(),
          user == null ? null : user.userId());
    }
    jdbcTemplate.update(
        """
        update delivery_purchase_receivings
        set purchase_order_checked = true, final_checked = true, updated_at = current_timestamp
        where case_id = ?
        """,
        caseId);
    return purchaseReceiving(caseId);
  }

  @PostMapping("/purchases/{caseId}/import")
  PurchaseReceivingDto importPurchase(@PathVariable("caseId") long caseId, CurrentUser user) {
    requireRole(user, "ADMIN");
    if (!exists(
        "select count(*) from delivery_purchase_order_confirmations where case_id = ? and status = 'CONFIRMED'",
        caseId)) {
      throw business(
          HttpStatus.CONFLICT,
          "PURCHASE_ORDER_FINAL_CONFIRM_REQUIRED",
          "仕入発注書の最終確認を入力してください。");
    }
    jdbcTemplate.update(
        """
        update delivery_purchase_imports
        set import_status = '取込済み', voucher_no = coalesce(voucher_no, 'PU-2025-00921'),
            imported_by = ?, imported_at = current_timestamp
        where case_id = ?
        """,
        user == null ? null : user.userId(),
        caseId);
    updateProductionInstructionStatus(caseId, "仕入取込済み", "仕入データ取込", user);
    jdbcTemplate.update(
        "update delivery_completion_checks set status = '完了', updated_at = current_timestamp where case_id = ? and check_name = '仕入側完成'",
        caseId);
    advanceToFinalEstimateAfterPurchaseImport(caseId);
    return purchaseReceiving(caseId);
  }

  @GetMapping("/customer-orders/{caseId}")
  CustomerOrderDto customerOrder(@PathVariable("caseId") long caseId) {
    ensureCustomerOrder(caseId);
    return jdbcTemplate.queryForObject(
        """
        select o.customer_order_id, o.case_id, c.case_no, c.customer_name, q.total_amount,
               o.order_no, o.received_status, o.received_date, o.customer_contact_name,
               o.amount_checked, o.quantity_checked, o.file_id, o.remark
        from delivery_customer_orders o
        join core_cases c on c.case_id = o.case_id
        left join quote_final_estimates q on q.final_estimate_id = o.final_estimate_id
        where o.case_id = ?
        order by o.customer_order_id desc
        limit 1
        """,
        this::order,
        caseId);
  }

  @PostMapping("/customer-orders/{caseId}/receive")
  CustomerOrderDto receiveCustomerOrder(
      @PathVariable("caseId") long caseId, @RequestBody CustomerOrderInput input, CurrentUser user) {
    return saveCustomerOrderStatus(
        caseId,
        new CustomerOrderInput(
            input.orderNo(),
            "受領済",
            input.receivedDate(),
            input.customerContactName(),
            input.amountChecked(),
            input.quantityChecked(),
            input.fileId(),
            input.remark()),
        user);
  }

  @PutMapping("/customer-orders/{caseId}")
  CustomerOrderDto saveCustomerOrderStatus(
      @PathVariable("caseId") long caseId, @RequestBody CustomerOrderInput input, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    ensureCustomerOrder(caseId);
    String receivedStatus = normalizeCustomerOrderStatus(input.receivedStatus());
    jdbcTemplate.update(
        """
        update delivery_customer_orders
        set order_no = ?, received_status = ?,
            received_date = case when ? = '受領済' then coalesce(?, current_date) else null end,
            received_by = ?, customer_contact_name = ?, amount_checked = ?,
            quantity_checked = ?, file_id = ?, remark = ?, updated_at = current_timestamp
        where case_id = ?
        order by customer_order_id desc
        limit 1
        """,
        trimToNull(input.orderNo()),
        receivedStatus,
        receivedStatus,
        sqlDate(input.receivedDate()),
        "受領済".equals(receivedStatus) ? (user == null ? null : user.userId()) : null,
        input.customerContactName(),
        Boolean.TRUE.equals(input.amountChecked()),
        Boolean.TRUE.equals(input.quantityChecked()),
        input.fileId(),
        input.remark(),
        caseId);
    if ("受領済".equals(receivedStatus) || "不要".equals(receivedStatus)) {
      advanceAfterCustomerOrderAccepted(caseId, receivedStatus);
    }
    return customerOrder(caseId);
  }

  @GetMapping("/sales-imports/{caseId}")
  SalesImportDto salesImport(@PathVariable("caseId") long caseId) {
    ensureSalesImport(caseId);
    return jdbcTemplate.queryForObject(
        """
        select s.sales_import_id, s.case_id, c.case_no, c.customer_name, o.order_no,
               q.total_amount, s.sales_voucher_no, s.import_status,
               s.aladdin_posting_status, s.imported_at
        from delivery_sales_imports s
        join core_cases c on c.case_id = s.case_id
        left join delivery_customer_orders o on o.customer_order_id = s.customer_order_id
        left join quote_final_estimates q on q.final_estimate_id = o.final_estimate_id
        where s.case_id = ?
        order by s.sales_import_id desc
        limit 1
        """,
        this::sales,
        caseId);
  }

  @PostMapping("/sales-imports/{caseId}/import")
  SalesImportDto importSales(@PathVariable("caseId") long caseId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES_MANAGER");
    if (!exists(
        "select count(*) from business_files where case_id = ? and biz_type = 'sales_import' and file_type = 'sales_excel'",
        caseId)) {
      throw business(HttpStatus.CONFLICT, "SALES_IMPORT_EXPORT_REQUIRED", "売上取込ファイルを作成してから実行してください。");
    }
    jdbcTemplate.update(
        """
        update delivery_sales_imports
        set import_status = '取込済み', sales_voucher_no = coalesce(sales_voucher_no, 'SL-2025-00318'),
            aladdin_posting_status = '計上済み', imported_by = ?, imported_at = current_timestamp
        where case_id = ?
        """,
        user == null ? null : user.userId(),
        caseId);
    jdbcTemplate.update(
        "update delivery_completion_checks set status = '完了', updated_at = current_timestamp where case_id = ? and check_name = '売上側完成'",
        caseId);
    salesPostingService.markImported(caseId);
    updateCaseStatus(caseId, "POSTED", "売上データ取込");
    return salesImport(caseId);
  }

  @GetMapping("/completion-checks/{caseId}")
  List<CompletionCheckDto> completionChecks(@PathVariable("caseId") long caseId) {
    return jdbcTemplate.query(
        """
        select completion_check_id, check_name, detail, status
        from delivery_completion_checks
        where case_id = ?
        order by completion_check_id
        """,
        (rs, rowNum) ->
            new CompletionCheckDto(
                rs.getLong("completion_check_id"),
                rs.getString("check_name"),
                rs.getString("detail"),
                rs.getString("status")),
        caseId);
  }

  private void updateCaseStatus(long caseId, String status, String action) {
    jdbcTemplate.update(
        "update core_cases set status = ?, updated_at = current_timestamp where case_id = ?",
        status,
        caseId);
    jdbcTemplate.update(
        """
        insert into core_business_activities (case_id, actor_name, action_text, activity_type, color)
        values (?, 'QuoteFlow', ?, 'DELIVERY_FINANCE', 'blue')
        """,
        caseId,
        action);
  }

  private void advanceToFinalEstimateAfterPurchaseImport(long caseId) {
    String currentStatus =
        jdbcTemplate.queryForObject("select status from core_cases where case_id = ?", String.class, caseId);
    if ("SHIPPED".equals(currentStatus)
        || "RECEIVED".equals(currentStatus)
        || "WAITING_PURCHASE_POSTING".equals(currentStatus)) {
      jdbcTemplate.update(
          """
          update core_cases
          set quote_status = 'FINAL_QUOTE_IN_PROGRESS',
              updated_at = current_timestamp
          where case_id = ?
          """,
          caseId);
      updateCaseStatus(caseId, "WAITING_FINAL_ESTIMATE", "仕入データ取込完了・最終見積へ");
    }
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
    jdbcTemplate.update(
        """
        insert into delivery_customer_orders (case_id, received_status)
        select ?, '未受領'
        where not exists (select 1 from delivery_customer_orders o where o.case_id = ?)
        """,
        caseId,
        caseId);
  }

  private void advanceAfterCustomerOrderAccepted(long caseId, String receivedStatus) {
    int updated =
        jdbcTemplate.update(
            """
            update core_cases
            set status = 'SALES_DATA_NOT_IMPORTED', updated_at = current_timestamp
            where case_id = ? and status = 'CUSTOMER_ORDER_NOT_RECEIVED'
            """,
            caseId);
    if (updated > 0) {
      jdbcTemplate.update(
          """
          insert into core_business_activities (case_id, actor_name, action_text, activity_type, color)
          values (?, 'QuoteFlow', ?, 'DELIVERY_FINANCE', 'blue')
          """,
          caseId,
          "受領済".equals(receivedStatus) ? "顧客発注書受領" : "顧客注文書不要確認");
    }
  }

  private void ensureSalesImport(long caseId) {
    ensureCustomerOrder(caseId);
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

  private void upsertReceivingConfirmation(
      long caseId, String confirmationType, ReceivingConfirmationInput input, CurrentUser user) {
    Long packageId = currentPackageId(caseId);
    String factoryName = defaultString(input.factoryName(), firstFactoryName(caseId));
    if (exists("select count(*) from delivery_receiving_confirmations where case_id = ?", caseId)) {
      jdbcTemplate.update(
          """
          update delivery_receiving_confirmations
          set package_id = ?, confirmation_type = ?, factory_name = ?, shipped_date = ?,
              confirmed_date = ?, confirmed_quantity = ?, inspection_result = ?,
              confirmed_by = ?, remark = ?, status = 'CONFIRMED'
          where case_id = ?
          """,
          packageId,
          confirmationType,
          factoryName,
          sqlDate(input.shippedDate()),
          sqlDate(input.confirmedDate()),
          input.confirmedQuantity(),
          input.inspectionResult(),
          user == null ? null : user.userId(),
          input.remark(),
          caseId);
    } else {
      jdbcTemplate.update(
          """
          insert into delivery_receiving_confirmations
            (case_id, package_id, confirmation_type, factory_name, shipped_date,
             confirmed_date, confirmed_quantity, inspection_result, confirmed_by, remark, status)
          values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'CONFIRMED')
          """,
          caseId,
          packageId,
          confirmationType,
          factoryName,
          sqlDate(input.shippedDate()),
          sqlDate(input.confirmedDate()),
          input.confirmedQuantity(),
          input.inspectionResult(),
          user == null ? null : user.userId(),
          input.remark());
    }
  }

  private String defaultConfirmationType(long caseId) {
    List<String> values =
        jdbcTemplate.query(
            """
            select r.shipment_destination_type
            from production_routes r
            join production_delivery_packages p on p.production_delivery_package_id = r.package_id
            where p.case_id = ? and p.active_marker = 'CURRENT'
            order by p.production_delivery_package_id desc
            limit 1
            """,
            (rs, rowNum) -> rs.getString("shipment_destination_type"),
            caseId);
    return values.stream().findFirst().filter("FINAL_CUSTOMER"::equals).map(value -> "DIRECT_DELIVERY").orElse("RECEIVING");
  }

  private Long currentPackageId(long caseId) {
    List<Long> values =
        jdbcTemplate.query(
            """
            select production_delivery_package_id
            from production_delivery_packages
            where case_id = ? and active_marker = 'CURRENT'
            order by production_delivery_package_id desc
            limit 1
            """,
            (rs, rowNum) -> rs.getLong("production_delivery_package_id"),
            caseId);
    return values.isEmpty() ? null : values.get(0);
  }

  private String firstFactoryName(long caseId) {
    List<String> values =
        jdbcTemplate.query(
            """
            select f.factory_name
            from delivery_purchase_receivings r
            left join platform_factories f on f.factory_id = r.factory_id
            where r.case_id = ?
            order by r.purchase_receiving_id desc
            limit 1
            """,
            (rs, rowNum) -> rs.getString("factory_name"),
            caseId);
    return values.isEmpty() ? null : values.get(0);
  }

  private boolean exists(String sql, long caseId) {
    Long count = jdbcTemplate.queryForObject(sql, Long.class, caseId);
    return count != null && count > 0;
  }

  private static Date sqlDate(String value) {
    return value == null || value.isBlank() ? null : Date.valueOf(value);
  }

  private static String defaultString(String value, String fallback) {
    return value == null || value.isBlank() ? fallback : value;
  }

  private static String normalizeCustomerOrderStatus(String value) {
    String status = defaultString(value, "未受領");
    if (!CUSTOMER_ORDER_RECEIVED_STATUSES.contains(status)) {
      throw business(HttpStatus.BAD_REQUEST, "CUSTOMER_ORDER_STATUS_INVALID", "注文書受領状況が正しくありません。");
    }
    return status;
  }

  private static String trimToNull(String value) {
    if (value == null || value.isBlank()) {
      return null;
    }
    return value.trim();
  }

  private static ResponseStatusException business(HttpStatus status, String code, String message) {
    return new ResponseStatusException(status, code + ": " + message);
  }

  private void requireRole(CurrentUser user, String... roles) {
    String role = user == null ? null : user.roleCode();
    for (String allowed : roles) {
      if (allowed.equals(role)) {
        return;
      }
    }
    throw new ResponseStatusException(HttpStatus.FORBIDDEN, "この操作を行う権限がありません。");
  }

  private void updateProductionInstructionStatus(long caseId, String toStatus, String action, CurrentUser user) {
    List<ProductionInstructionState> instructions =
        jdbcTemplate.query(
            """
            select production_instruction_id, status
            from production_instructions
            where case_id = ?
            order by production_instruction_id desc
            limit 1
            """,
            (rs, rowNum) ->
                new ProductionInstructionState(
                    rs.getLong("production_instruction_id"), rs.getString("status")),
            caseId);
    if (instructions.isEmpty()) {
      return;
    }
    ProductionInstructionState current = instructions.get(0);
    jdbcTemplate.update(
        "update production_instructions set status = ? where production_instruction_id = ?",
        toStatus,
        current.productionInstructionId());
    jdbcTemplate.update(
        """
        insert into production_status_history
          (case_id, production_instruction_id, from_status, to_status, action, operator)
        values (?, ?, ?, ?, ?, ?)
        """,
        caseId,
        current.productionInstructionId(),
        current.status(),
        toStatus,
        action,
        user == null ? null : user.userId());
  }

  private PurchaseReceivingDto purchase(ResultSet rs, int rowNum) throws SQLException {
    return new PurchaseReceivingDto(
        rs.getLong("purchase_receiving_id"),
        rs.getLong("case_id"),
        rs.getString("factory_name"),
        date(rs, "shipped_date"),
        date(rs, "received_date"),
        rs.getObject("received_quantity", Integer.class),
        rs.getString("inspection_result"),
        rs.getBoolean("purchase_order_checked"),
        rs.getBoolean("final_checked"),
        rs.getString("status"),
        rs.getString("voucher_no"),
        rs.getString("import_status"),
        rs.getTimestamp("imported_at") == null ? null : rs.getTimestamp("imported_at").toLocalDateTime().toString(),
        rs.getString("confirmation_type"),
        date(rs, "confirmed_date"),
        rs.getObject("confirmed_quantity", Integer.class),
        rs.getString("confirmation_remark"),
        rs.getObject("purchase_order_file_id", Long.class),
        rs.getBoolean("quantity_matched"),
        rs.getBoolean("amount_matched"),
        rs.getString("difference_note"),
        rs.getTimestamp("purchase_order_confirmed_at") == null
            ? null
            : rs.getTimestamp("purchase_order_confirmed_at").toLocalDateTime().toString(),
        rs.getString("purchase_order_confirmation_status"));
  }

  private CustomerOrderDto order(ResultSet rs, int rowNum) throws SQLException {
    return new CustomerOrderDto(
        rs.getLong("customer_order_id"),
        rs.getLong("case_id"),
        rs.getString("case_no"),
        rs.getString("customer_name"),
        rs.getBigDecimal("total_amount"),
        rs.getString("order_no"),
        rs.getString("received_status"),
        date(rs, "received_date"),
        rs.getString("customer_contact_name"),
        rs.getBoolean("amount_checked"),
        rs.getBoolean("quantity_checked"),
        rs.getObject("file_id", Long.class),
        rs.getString("remark"));
  }

  private SalesImportDto sales(ResultSet rs, int rowNum) throws SQLException {
    return new SalesImportDto(
        rs.getLong("sales_import_id"),
        rs.getLong("case_id"),
        rs.getString("case_no"),
        rs.getString("customer_name"),
        rs.getString("order_no"),
        rs.getBigDecimal("total_amount"),
        rs.getString("sales_voucher_no"),
        rs.getString("import_status"),
        rs.getString("aladdin_posting_status"),
        rs.getTimestamp("imported_at") == null ? null : rs.getTimestamp("imported_at").toLocalDateTime().toString());
  }

  private static String date(ResultSet rs, String column) throws SQLException {
    return rs.getDate(column) == null ? null : rs.getDate(column).toLocalDate().toString();
  }

  record PurchaseReceivingDto(
      long purchaseReceivingId,
      long caseId,
      String factoryName,
      String shippedDate,
      String receivedDate,
      Integer receivedQuantity,
      String inspectionResult,
      boolean purchaseOrderChecked,
      boolean finalChecked,
      String status,
      String voucherNo,
      String importStatus,
      String importedAt,
      String confirmationType,
      String confirmedDate,
      Integer confirmedQuantity,
      String confirmationRemark,
      Long purchaseOrderFileId,
      boolean quantityMatched,
      boolean amountMatched,
      String differenceNote,
      String purchaseOrderConfirmedAt,
      String purchaseOrderConfirmationStatus) {}

  record ReceivingConfirmationInput(
      String confirmationType,
      String factoryName,
      String shippedDate,
      String confirmedDate,
      Integer confirmedQuantity,
      String inspectionResult,
      String remark) {}

  record PurchaseOrderConfirmationInput(
      Long purchaseOrderFileId,
      Boolean purchaseOrderUploaded,
      Boolean quantityMatched,
      Boolean amountMatched,
      String differenceNote,
      String remark) {}

  record CustomerOrderDto(
      long customerOrderId,
      long caseId,
      String caseNo,
      String customerName,
      java.math.BigDecimal finalTotalAmount,
      String orderNo,
      String receivedStatus,
      String receivedDate,
      String customerContactName,
      boolean amountChecked,
      boolean quantityChecked,
      Long fileId,
      String remark) {}

  record CustomerOrderInput(
      String orderNo,
      String receivedStatus,
      String receivedDate,
      String customerContactName,
      Boolean amountChecked,
      Boolean quantityChecked,
      Long fileId,
      String remark) {}

  record SalesImportDto(
      long salesImportId,
      long caseId,
      String caseNo,
      String customerName,
      String customerOrderNo,
      java.math.BigDecimal finalTotalAmount,
      String salesVoucherNo,
      String importStatus,
      String aladdinPostingStatus,
      String importedAt) {}

  record CompletionCheckDto(long completionCheckId, String checkName, String detail, String status) {}

  record ProductionInstructionState(long productionInstructionId, String status) {}
}
