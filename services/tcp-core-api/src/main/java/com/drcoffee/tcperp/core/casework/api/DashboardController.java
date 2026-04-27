package com.drcoffee.tcperp.core.casework.api;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/core/v1")
class DashboardController {
  private final JdbcTemplate jdbcTemplate;

  DashboardController(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  @GetMapping("/dashboard")
  DashboardDto dashboard() {
    return new DashboardDto(kpis(), todos(), activities(), flowSteps());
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

  private List<KpiDto> kpis() {
    return List.of(
        new KpiDto("進行中案件", count("status <> 'COMPLETED' and status <> 'LOST_OR_CANCELLED'")),
        new KpiDto("概算待ち", count("status in ('WAITING_ESTIMATE','ESTIMATE_PENDING_APPROVAL')")),
        new KpiDto("校正中", count("status like 'PROOF%' or status like 'PLATEMAKING%'")),
        new KpiDto("最終見積待ち", count("status = 'WAITING_FINAL_ESTIMATE'")),
        new KpiDto("顧客発注書未受領", count("status = 'CUSTOMER_ORDER_NOT_RECEIVED'")),
        new KpiDto("売上データ未取込", count("status = 'SALES_DATA_NOT_IMPORTED'")));
  }

  private long count(String condition) {
    Long value = jdbcTemplate.queryForObject("select count(*) from core_cases where " + condition, Long.class);
    return value == null ? 0 : value;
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

  private List<ActivityDto> activities() {
    return jdbcTemplate.query(
        """
        select actor_name, action_text, color, occurred_at
        from core_business_activities
        order by occurred_at desc, activity_id desc
        limit 10
        """,
        this::activity);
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

  record DashboardDto(
      List<KpiDto> kpis,
      List<TodoDto> todos,
      List<ActivityDto> activities,
      List<FlowStepDto> flowSteps) {}

  record KpiDto(String title, long value) {}

  record TodoDto(String no, String title, String ownerRole, String status) {}

  record ActivityDto(String actor, String action, String color, String occurredAt) {}

  record FlowStepDto(String title, String detail, String status) {}
}
