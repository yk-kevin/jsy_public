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
@RequestMapping("/api/cases")
class CaseCompletionController {
  private final JdbcTemplate jdbcTemplate;

  CaseCompletionController(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  @GetMapping("/{caseId}/completion-checks")
  CaseCompletionDto checks(@PathVariable("caseId") long caseId) {
    List<CaseCompletionCheckDto> checks =
        List.of(
            check("仕入側完成", purchaseDone(caseId), "仕入データ取込が完了していること"),
            check("売上側完成", salesDone(caseId), "売上データ取込が完了していること"),
            check("顧客発注書受領済み", customerOrderReceived(caseId), "顧客発注書が受領済みであること"),
            check("最終見積确认済み", finalEstimateConfirmed(caseId), "最終見積の顧客確認が登録済みであること"),
            check("必要文件已关联", requiredFilesLinked(caseId), "業務ファイルが1件以上関連付け済みであること"));
    boolean canComplete = checks.stream().allMatch(CaseCompletionCheckDto::passed);
    String status =
        jdbcTemplate.queryForObject("select status from core_cases where case_id = ?", String.class, caseId);
    return new CaseCompletionDto(caseId, canComplete, "COMPLETED".equals(status) ? "完了" : status, checks);
  }

  @PostMapping("/{caseId}/complete")
  CaseCompletionDto complete(@PathVariable("caseId") long caseId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES_MANAGER", "ACCOUNTING", "FINANCE");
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

  private boolean salesDone(long caseId) {
    return exists("select count(*) from delivery_sales_imports where case_id = ? and import_status = '取込済み'", caseId);
  }

  private boolean customerOrderReceived(long caseId) {
    return exists("select count(*) from delivery_customer_orders where case_id = ? and received_status = '受領済み'", caseId);
  }

  private boolean finalEstimateConfirmed(long caseId) {
    return exists("select count(*) from quote_final_feedback where case_id = ? and decision = 'confirmed'", caseId);
  }

  private boolean requiredFilesLinked(long caseId) {
    return exists("select count(*) from business_files where case_id = ?", caseId);
  }

  private boolean exists(String sql, long caseId) {
    Long count = jdbcTemplate.queryForObject(sql, Long.class, caseId);
    return count != null && count > 0;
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

  record CaseCompletionDto(
      long caseId, boolean canComplete, String caseStatus, List<CaseCompletionCheckDto> checks) {}

  record CaseCompletionCheckDto(String name, boolean passed, String status, String detail) {}
}
