package com.drcoffee.tcperp.deliveryfinance.api;

import com.drcoffee.tcperp.common.security.CurrentUser;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/delivery-finance/v1")
class DeliveryFinanceWorkflowController {
  private final JdbcTemplate jdbcTemplate;

  DeliveryFinanceWorkflowController(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  @GetMapping("/purchases/{caseId}/receiving")
  PurchaseReceivingDto purchaseReceiving(@PathVariable("caseId") long caseId) {
    return jdbcTemplate.queryForObject(
        """
        select r.purchase_receiving_id, r.case_id, f.factory_name, r.shipped_date,
               r.received_date, r.received_quantity, r.inspection_result,
               r.purchase_order_checked, r.final_checked, r.status,
               i.voucher_no, i.import_status, i.imported_at
        from delivery_purchase_receivings r
        left join platform_factories f on f.factory_id = r.factory_id
        left join delivery_purchase_imports i on i.purchase_receiving_id = r.purchase_receiving_id
        where r.case_id = ?
        order by r.purchase_receiving_id desc
        limit 1
        """,
        this::purchase,
        caseId);
  }

  @PostMapping("/purchases/{caseId}/receiving")
  PurchaseReceivingDto savePurchaseReceiving(@PathVariable("caseId") long caseId, CurrentUser user) {
    requireRole(user, "ADMIN", "WAREHOUSE");
    jdbcTemplate.update(
        """
        update delivery_purchase_receivings
        set status = '入荷済み', purchase_order_checked = true, final_checked = true,
            updated_at = current_timestamp
        where case_id = ?
        """,
        caseId);
    updateProductionInstructionStatus(caseId, "入荷済み", "入荷確認保存", null);
    updateCaseStatus(caseId, "WAITING_PURCHASE_POSTING", "入荷確認保存");
    return purchaseReceiving(caseId);
  }

  @PostMapping("/purchases/{caseId}/import")
  PurchaseReceivingDto importPurchase(@PathVariable("caseId") long caseId, CurrentUser user) {
    requireRole(user, "ADMIN", "WAREHOUSE");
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
    return purchaseReceiving(caseId);
  }

  @GetMapping("/customer-orders/{caseId}")
  CustomerOrderDto customerOrder(@PathVariable("caseId") long caseId) {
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
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    jdbcTemplate.update(
        """
        update delivery_customer_orders
        set order_no = ?, received_status = '受領済み', received_date = current_date,
            received_by = ?, customer_contact_name = ?, amount_checked = ?,
            quantity_checked = ?, file_id = ?, remark = ?, updated_at = current_timestamp
        where case_id = ?
        """,
        input.orderNo(),
        user == null ? null : user.userId(),
        input.customerContactName(),
        Boolean.TRUE.equals(input.amountChecked()),
        Boolean.TRUE.equals(input.quantityChecked()),
        input.fileId(),
        input.remark(),
        caseId);
    updateCaseStatus(caseId, "SALES_DATA_NOT_IMPORTED", "顧客発注書受領");
    return customerOrder(caseId);
  }

  @GetMapping("/sales-imports/{caseId}")
  SalesImportDto salesImport(@PathVariable("caseId") long caseId) {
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
    requireRole(user, "ADMIN", "ACCOUNTING", "FINANCE");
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

  private void requireRole(CurrentUser user, String... roles) {
    String role = user == null ? null : user.roleCode();
    for (String allowed : roles) {
      if (allowed.equals(role) || ("ACCOUNTING".equals(allowed) && "FINANCE".equals(role))) {
        return;
      }
    }
    throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Forbidden");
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
        rs.getTimestamp("imported_at") == null ? null : rs.getTimestamp("imported_at").toLocalDateTime().toString());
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
      String importedAt) {}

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
