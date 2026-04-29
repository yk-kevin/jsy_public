package com.drcoffee.tcperp.core.casework.api;

import com.drcoffee.tcperp.common.security.CurrentUser;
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
        new KpiDto("進行中案件", cases.stream().filter(this::inProgress).count()),
        new KpiDto("概算待ち", cases.stream().filter(this::estimatePending).count()),
        new KpiDto("校正中", cases.stream().filter(this::proofing).count()),
        new KpiDto("最終見積待ち", cases.stream().filter(this::finalEstimatePending).count()),
        new KpiDto("顧客発注書未受領", cases.stream().filter(c -> "CUSTOMER_ORDER_NOT_RECEIVED".equals(c.status().name())).count()),
        new KpiDto("売上データ未取込", cases.stream().filter(c -> "SALES_DATA_NOT_IMPORTED".equals(c.status().name())).count()));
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
        new FlowStepDto("概算", "営業が顧客反馈を登记", "完了"),
        new FlowStepDto("校正", "制版・工場共有から受入まで", "進行中"),
        new FlowStepDto("生产", "下版・生産連絡・入荷", "進行中"),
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
                    item.statusLabel(),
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

  private boolean estimatePending(CaseRecord item) {
    return "WAITING_ESTIMATE".equals(item.status().name()) || "ESTIMATE_PENDING_APPROVAL".equals(item.status().name());
  }

  private boolean proofing(CaseRecord item) {
    String status = item.status().name();
    return status.startsWith("PROOF") || status.startsWith("PLATEMAKING") || "REPROOF_REQUIRED".equals(status);
  }

  private boolean finalEstimatePending(CaseRecord item) {
    return "WAITING_FINAL_ESTIMATE".equals(item.status().name())
        || "FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK".equals(item.status().name());
  }

  private int stepIndex(CaseRecord item) {
    String status = item.status().name();
    if (Set.of("INQUIRY_DRAFT", "WAITING_SPEC_INPUT", "WAITING_ESTIMATE", "ESTIMATE_PENDING_APPROVAL", "SPEC_CHANGE_RECALCULATION").contains(status)) {
      return 0;
    }
    if ("ESTIMATE_PENDING_CUSTOMER_CONFIRMATION".equals(status)) {
      return 1;
    }
    if (Set.of("WAITING_ARTWORK", "ARTWORK_REGISTERED", "PROOF_REQUEST_CREATED", "REPROOF_REQUIRED").contains(status)) {
      return 2;
    }
    if (status.startsWith("PLATEMAKING") || "PROOF_PDF_READY".equals(status) || "PROOF_SAMPLE_IN_PROGRESS".equals(status)) {
      return 3;
    }
    if (Set.of("PROOF_SAMPLE_SHIPPED", "PROOF_SAMPLE_RECEIVING", "CUSTOMER_PROOF_CONFIRMING").contains(status)) {
      return 4;
    }
    if (Set.of("PROOF_APPROVED", "WAITING_PLATE_RELEASE", "WAITING_FINAL_ESTIMATE", "FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK").contains(status)) {
      return 5;
    }
    if ("CUSTOMER_ORDER_NOT_RECEIVED".equals(status)) {
      return 6;
    }
    if ("PLATE_RELEASED_BOM_LOCKED".equals(status) || "WAITING_PRODUCTION_ORDER".equals(status)) {
      return 7;
    }
    if (status.startsWith("PRODUCTION")) {
      return 8;
    }
    if ("RECEIVED".equals(status) || "SHIPPED".equals(status)) {
      return 9;
    }
    return 10;
  }

  record DashboardDto(
      List<KpiDto> kpis,
      List<TodoDto> todos,
      List<ActivityDto> activities,
      List<FlowStepDto> flowSteps,
      List<FlowRowDto> flowRows,
      ProofSummaryDto proofSummary,
      Long currentUserId) {}

  record KpiDto(String title, long value) {}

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
