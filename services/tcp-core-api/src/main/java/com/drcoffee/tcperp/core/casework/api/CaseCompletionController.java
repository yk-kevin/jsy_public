package com.drcoffee.tcperp.core.casework.api;

import com.drcoffee.tcperp.common.security.CurrentUser;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/core/v1/cases")
class CaseCompletionController {
  private final JdbcTemplate jdbcTemplate;

  CaseCompletionController(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  @GetMapping("/{caseId}/completion-checks")
  CaseCompletionDto checks(@PathVariable("caseId") long caseId) {
    List<CaseCompletionCheckDto> checks =
        List.of(
            check("工場出荷完了", factoryShipmentDone(caseId), "工場の出荷完了が記録済みであること"),
            check("入荷/直送確認済み", receivingOrDirectConfirmed(caseId), "入荷確認または直送・納品確認が保存済みであること"),
            check("発注書内容最終確認済み", purchaseOrderFinalConfirmed(caseId), "発注書内容の最終確認が完了していること"),
            check("仕入側完成", purchaseDone(caseId), "仕入データ取込が完了していること"),
            check("売上側完成", salesDone(caseId), "売上データ取込が完了していること"),
            check("注文書確認済", customerOrderReceived(caseId), "注文書受領状況が受領済または不要であること"),
            check("最終見積確認済み", finalEstimateConfirmed(caseId), "最終見積の顧客確認が登録済みであること"),
            check("必要書類関連付け済み", requiredFilesLinked(caseId), "仕様書、発注書、顧客発注書、売上取込ファイルが関連付け済みであること"));
    boolean canComplete = checks.stream().allMatch(CaseCompletionCheckDto::passed);
    String status =
        jdbcTemplate.queryForObject("select status from core_cases where case_id = ?", String.class, caseId);
    return new CaseCompletionDto(caseId, canComplete, "COMPLETED".equals(status) ? "完了" : status, checks);
  }

  @PostMapping("/{caseId}/complete")
  CaseCompletionDto complete(@PathVariable("caseId") long caseId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES_MANAGER");
    CaseCompletionDto current = checks(caseId);
    if (!current.canComplete()) {
      throw new IllegalArgumentException("案件完結条件が未達です");
    }
    String fromStatus =
        jdbcTemplate.queryForObject("select status from core_cases where case_id = ?", String.class, caseId);
    jdbcTemplate.update(
        "update core_cases set status = 'COMPLETED', updated_at = current_timestamp where case_id = ?",
        caseId);
    jdbcTemplate.update(
        """
        insert into core_case_status_history
          (case_id, actor_user_id, from_status, to_status, reason, related_document_type, related_document_id, remark)
        values (?, ?, ?, 'COMPLETED', '案件完結', 'CASE', ?, '完結条件を満たしたため案件完結')
        """,
        caseId,
        user == null ? null : user.userId(),
        fromStatus,
        String.valueOf(caseId));
    jdbcTemplate.update(
        """
        insert into core_business_activities (case_id, actor_name, action_text, activity_type, color)
        values (?, 'QuoteFlow', '案件完結', 'CASE', 'green')
        """,
        caseId);
    return checks(caseId);
  }

  private CaseCompletionCheckDto check(String name, boolean passed, String detail) {
    return new CaseCompletionCheckDto(name, passed, passed ? "完了" : "未完了", detail);
  }

  private boolean purchaseDone(long caseId) {
    return exists("select count(*) from delivery_purchase_imports where case_id = ? and import_status = '取込済み'", caseId);
  }

  private boolean factoryShipmentDone(long caseId) {
    return exists(
        """
        select count(*)
        from production_status_history
        where case_id = ? and to_status in ('SHIPPED', '出荷済み')
        """,
        caseId)
        || exists("select count(*) from core_cases where case_id = ? and status in ('SHIPPED', 'RECEIVED', 'WAITING_PURCHASE_POSTING', 'WAITING_FINAL_ESTIMATE', 'FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK', 'CUSTOMER_ORDER_NOT_RECEIVED', 'SALES_DATA_NOT_IMPORTED', 'POSTED', 'COMPLETED')", caseId);
  }

  private boolean receivingOrDirectConfirmed(long caseId) {
    return exists(
        "select count(*) from delivery_receiving_confirmations where case_id = ? and status = 'CONFIRMED'",
        caseId);
  }

  private boolean purchaseOrderFinalConfirmed(long caseId) {
    return exists(
        "select count(*) from delivery_purchase_order_confirmations where case_id = ? and status = 'CONFIRMED'",
        caseId);
  }

  private boolean salesDone(long caseId) {
    return exists("select count(*) from delivery_sales_imports where case_id = ? and import_status = '取込済み'", caseId);
  }

  private boolean customerOrderReceived(long caseId) {
    return exists(
        "select count(*) from delivery_customer_orders where case_id = ? and received_status in ('受領済', '不要')",
        caseId);
  }

  private boolean finalEstimateConfirmed(long caseId) {
    return exists("select count(*) from quote_final_feedback where case_id = ? and decision = 'confirmed'", caseId);
  }

  private boolean requiredFilesLinked(long caseId) {
    return exists(
            """
            select count(*)
            from business_files
            where case_id = ? and biz_type = 'production_delivery_package' and file_type = 'specification'
            """,
            caseId)
        && exists(
            """
            select count(*)
            from business_files
            where case_id = ?
              and biz_type = 'production_delivery_package'
              and file_type in ('factory_order', 'purchase_order')
            """,
            caseId)
        && exists(
            """
            select count(*)
            from business_files
            where case_id = ? and biz_type = 'customer_order' and file_type = 'customer_order'
            """,
            caseId)
        && exists(
            """
            select count(*)
            from business_files
            where case_id = ? and biz_type = 'sales_import' and file_type = 'sales_excel'
            """,
            caseId);
  }

  private boolean exists(String sql, long caseId) {
    Long count = jdbcTemplate.queryForObject(sql, Long.class, caseId);
    return count != null && count > 0;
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

  record CaseCompletionDto(
      long caseId, boolean canComplete, String caseStatus, List<CaseCompletionCheckDto> checks) {}

  record CaseCompletionCheckDto(String name, boolean passed, String status, String detail) {}
}
