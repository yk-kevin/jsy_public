package com.drcoffee.tcperp.core.casework.api;

import com.drcoffee.tcperp.common.security.CurrentUser;
import com.drcoffee.tcperp.common.domain.CaseQuoteStatus;
import com.drcoffee.tcperp.core.casework.domain.CaseRecord;
import com.drcoffee.tcperp.core.casework.infrastructure.JdbcCaseRepository;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/core/v1")
class DashboardController {
  private final JdbcTemplate jdbcTemplate;
  private final JdbcCaseRepository caseRepository;

  DashboardController(JdbcTemplate jdbcTemplate, JdbcCaseRepository caseRepository) {
    this.jdbcTemplate = jdbcTemplate;
    this.caseRepository = caseRepository;
  }

  @GetMapping("/dashboard")
  DashboardDto dashboard(CurrentUser user) {
    List<CaseRecord> cases = caseRepository.list(user);
    return new DashboardDto(
        kpis(cases),
        productionKpis(cases),
        todos(),
        activities(cases),
        flowSteps(),
        flowRows(cases, user),
        proofSummary(cases),
        user == null ? null : user.userId());
  }

  @GetMapping("/cases/{caseId}/timeline")
  List<ActivityDto> timeline(@PathVariable("caseId") long caseId) {
    return jdbcTemplate.query(
        """
        select actor_name, action_text, color, occurred_at
        from core_business_activities
        where case_id = ?
        order by occurred_at desc, activity_id desc
        """,
        this::activity,
        caseId);
  }

  private List<KpiDto> kpis(List<CaseRecord> cases) {
    return List.of(
        quoteKpi(CaseQuoteStatus.FIRST_QUOTE_IN_PROGRESS, cases),
        quoteKpi(CaseQuoteStatus.REQUOTE_IN_PROGRESS, cases),
        quoteKpi(CaseQuoteStatus.FINAL_QUOTE_IN_PROGRESS, cases),
        quoteKpi(CaseQuoteStatus.QUOTE_CONFIRMED, cases),
        quoteKpi(CaseQuoteStatus.QUOTE_TERMINATED, cases));
  }

  private KpiDto quoteKpi(CaseQuoteStatus status, List<CaseRecord> cases) {
    return new KpiDto(
        status.label(),
        cases.stream().filter(item -> status.equals(item.quoteStatus())).count(),
        status.name(),
        null);
  }

  private List<KpiDto> productionKpis(List<CaseRecord> cases) {
    return List.of(
        productionKpi("下版・生産連絡", "productionContact", cases),
        productionKpi("生産中", "productionInProgress", cases),
        productionKpi("生産完了", "productionCompleted", cases),
        productionKpi("最終見積", "finalQuote", cases),
        productionKpi("計上済み", "posted", cases));
  }

  private KpiDto productionKpi(String title, String statusGroup, List<CaseRecord> cases) {
    return new KpiDto(
        title,
        cases.stream().filter(item -> productionStatusGroup(statusGroup).contains(item.status().name())).count(),
        null,
        statusGroup);
  }

  private Set<String> productionStatusGroup(String statusGroup) {
    return switch (statusGroup) {
      case "productionContact" ->
          Set.of(
              "WAITING_PLATE_RELEASE",
              "PLATE_RELEASED_BOM_LOCKED",
              "WAITING_PRODUCTION_ORDER",
              "PRODUCTION_INSTRUCTION_SENT");
      case "productionInProgress" -> Set.of("PRODUCTION_IN_PROGRESS");
      case "productionCompleted" ->
          Set.of(
              "PRODUCTION_COMPLETED",
              "SHIPPED",
              "RECEIVED",
              "WAITING_PURCHASE_POSTING",
              "WAITING_FINAL_ESTIMATE");
      case "finalQuote" ->
          Set.of(
              "FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK",
              "CUSTOMER_ORDER_NOT_RECEIVED",
              "SALES_DATA_NOT_IMPORTED");
      case "posted" -> Set.of("POSTED", "COMPLETED");
      default -> Set.of();
    };
  }

  private List<TodoDto> todos() {
    return jdbcTemplate.query(
        """
        select todo_no, title, owner_role, status
        from core_todos
        order by todo_id desc
        limit 10
        """,
        (rs, rowNum) ->
            new TodoDto(
                rs.getString("todo_no"),
                rs.getString("title"),
                rs.getString("owner_role"),
                rs.getString("status")));
  }

  private List<ActivityDto> activities(List<CaseRecord> cases) {
    if (cases.isEmpty()) {
      return List.of();
    }
    Set<Long> ids = cases.stream().map(CaseRecord::caseId).collect(java.util.stream.Collectors.toSet());
    return jdbcTemplate.query(
        """
        select actor_name, action_text, color, occurred_at
        from core_business_activities
        where case_id in (%s)
        order by occurred_at desc, activity_id desc
        limit 10
        """
            .formatted(ids.stream().map(id -> "?").reduce((left, right) -> left + "," + right).orElse("?")),
        this::activity,
        ids.toArray());
  }

  private ActivityDto activity(ResultSet rs, int rowNum) throws SQLException {
    return new ActivityDto(
        rs.getString("actor_name"),
        rs.getString("action_text"),
        rs.getString("color"),
        rs.getTimestamp("occurred_at").toLocalDateTime().toString());
  }

  private List<FlowStepDto> flowSteps() {
    return List.of(
        new FlowStepDto("概算", "営業が顧客フィードバックを登録", "完了"),
        new FlowStepDto("校正", "制版・工場共有から受入まで", "進行中"),
        new FlowStepDto("生産", "下版・生産連絡・入荷", "進行中"),
        new FlowStepDto("売上", "発注書受領と売上取込", "未完了"));
  }

  private List<FlowRowDto> flowRows(List<CaseRecord> cases, CurrentUser user) {
    return cases.stream()
        .filter(this::inProgress)
        .sorted(
            Comparator.comparing((CaseRecord item) -> isPinned(item, user) ? 0 : 1)
                .thenComparing(CaseRecord::updatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
        .limit(30)
        .map(
            item ->
                new FlowRowDto(
                    item.caseId(),
                    item.caseNo(),
                    item.customerName(),
                    item.productName(),
                    item.salesUserId(),
                    item.salesUserName(),
                    item.status().name(),
                    flowStatusLabel(item),
                    stepIndex(item),
                    item.latestProofRoundNo() == null ? 0 : item.latestProofRoundNo(),
                    item.reproofCount() == null ? 0 : item.reproofCount(),
                    Boolean.TRUE.equals(item.firstProofDone()),
                    isPinned(item, user)))
        .toList();
  }

  private ProofSummaryDto proofSummary(List<CaseRecord> cases) {
    long total = cases.stream().filter(item -> item.latestProofRoundNo() != null && item.latestProofRoundNo() > 0).count();
    long reproof = cases.stream().filter(item -> item.reproofCount() != null && item.reproofCount() > 0).count();
    long firstProof = cases.stream().filter(item -> item.latestProofRoundNo() != null && item.latestProofRoundNo() == 1).count();
    long notStarted = cases.stream().filter(item -> item.latestProofRoundNo() == null || item.latestProofRoundNo() == 0).count();
    return new ProofSummaryDto(total, notStarted, firstProof, reproof);
  }

  private boolean isPinned(CaseRecord item, CurrentUser user) {
    return user != null && item.salesUserId() != null && item.salesUserId().equals(user.userId());
  }

  private boolean inProgress(CaseRecord item) {
    return !"COMPLETED".equals(item.status().name()) && !"LOST_OR_CANCELLED".equals(item.status().name());
  }

  private int stepIndex(CaseRecord item) {
    String status = item.status().name();
    if (Set.of(
            "INQUIRY_DRAFT",
            "WAITING_SPEC_INPUT",
            "WAITING_ESTIMATE",
            "ESTIMATE_PENDING_APPROVAL",
            "ESTIMATE_PENDING_CUSTOMER_CONFIRMATION",
            "SPEC_CHANGE_RECALCULATION")
        .contains(status)) {
      return 0;
    }
    if (Set.of(
            "WAITING_ARTWORK",
            "ARTWORK_REGISTERED",
            "PROOF_REQUEST_CREATED",
            "PLATEMAKING_IN_PROGRESS",
            "PROOF_PDF_READY",
            "PROOF_SAMPLE_IN_PROGRESS",
            "PROOF_SAMPLE_SHIPPED",
            "PROOF_SAMPLE_RECEIVING",
            "CUSTOMER_PROOF_CONFIRMING",
            "REPROOF_REQUIRED")
        .contains(status)) {
      return 1;
    }
    if (productionStatusGroup("productionContact").contains(status) || "PROOF_APPROVED".equals(status)) {
      return 2;
    }
    if (productionStatusGroup("productionInProgress").contains(status)) {
      return 3;
    }
    if (productionStatusGroup("productionCompleted").contains(status)) {
      return 4;
    }
    if (productionStatusGroup("finalQuote").contains(status)) {
      return 5;
    }
    if (productionStatusGroup("posted").contains(status)) {
      return 6;
    }
    return 0;
  }

  private String flowStatusLabel(CaseRecord item) {
    return switch (stepIndex(item)) {
      case 0 -> "見積中";
      case 1 -> "校正中";
      case 2 -> "下版・生産連絡";
      case 3 -> "生産中";
      case 4 -> "生産完了";
      case 5 -> "最終見積";
      case 6 -> "計上済み";
      default -> item.statusLabel();
    };
  }

  record DashboardDto(
      List<KpiDto> kpis,
      List<KpiDto> productionKpis,
      List<TodoDto> todos,
      List<ActivityDto> activities,
      List<FlowStepDto> flowSteps,
      List<FlowRowDto> flowRows,
      ProofSummaryDto proofSummary,
      Long currentUserId) {}

  record KpiDto(String title, long value, String quoteStatus, String statusGroup) {}

  record TodoDto(String no, String title, String ownerRole, String status) {}

  record ActivityDto(String actor, String action, String color, String occurredAt) {}

  record FlowStepDto(String title, String detail, String status) {}

  record FlowRowDto(
      long caseId,
      String caseNo,
      String customerName,
      String productName,
      Long salesUserId,
      String salesUserName,
      String status,
      String statusLabel,
      int stepIndex,
      int proofRoundNo,
      int reproofCount,
      boolean firstProofDone,
      boolean pinned) {}

  record ProofSummaryDto(long total, long notStarted, long firstProof, long reproof) {}
}
