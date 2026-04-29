package com.drcoffee.tcperp.core.casework.infrastructure;

import com.drcoffee.tcperp.common.domain.CaseStatus;
import com.drcoffee.tcperp.common.security.CurrentUser;
import com.drcoffee.tcperp.core.casework.domain.CaseRecord;
import com.drcoffee.tcperp.core.casework.domain.CaseStatusHistory;
import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcCaseRepository {
  private final JdbcTemplate jdbcTemplate;

  public JdbcCaseRepository(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  public CaseRecord create(
      String caseNo,
      Long customerId,
      String customerName,
      Long customerContactId,
      Long salesUserId,
      String productName,
      String productCategory,
      Integer expectedQuantity,
      List<Integer> expectedQuantityCandidates,
      Integer styleCount,
      LocalDate expectedDeliveryDate,
      LocalDate expectedDeliveryStartDate,
      LocalDate expectedDeliveryEndDate,
      String salesGroup) {
    long id =
        jdbcTemplate.queryForObject(
            "select coalesce(max(case_id), 1000) + 1 from core_cases", Long.class);
    CaseStatus status = CaseStatus.INQUIRY_DRAFT;
    jdbcTemplate.update(
        """
        insert into core_cases
          (case_id, case_no, customer_id, customer_name, customer_contact_id, sales_user_id, status,
           product_name, product_category, expected_quantity, expected_quantity_candidates, style_count, expected_delivery_date,
           expected_delivery_start_date, expected_delivery_end_date, sales_group)
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        id,
        caseNo,
        customerId,
        customerName,
        customerContactId,
        salesUserId,
        status.name(),
        productName,
        productCategory,
        expectedQuantity,
        serializeQuantities(expectedQuantityCandidates),
        styleCount,
        expectedDeliveryDate == null ? null : Date.valueOf(expectedDeliveryDate),
        expectedDeliveryStartDate == null ? null : Date.valueOf(expectedDeliveryStartDate),
        expectedDeliveryEndDate == null ? null : Date.valueOf(expectedDeliveryEndDate),
        salesGroup);
    return get(id);
  }

  public List<CaseRecord> list(CurrentUser user) {
    String base =
        """
        select case_id, case_no, customer_id, customer_name, customer_contact_id, sales_user_id, status,
               product_name, product_category, expected_quantity, expected_quantity_candidates, style_count, expected_delivery_date,
               expected_delivery_start_date, expected_delivery_end_date, sales_group,
               created_at, updated_at
        from core_cases
        """;
    if (user == null || "ADMIN".equals(user.roleCode())) {
      return jdbcTemplate.query(base + " order by case_id desc", this::mapCase);
    }
    if ("SALES".equals(user.roleCode())) {
      return jdbcTemplate.query(
          base + " where sales_group = ? order by case_id desc", this::mapCase, user.salesGroup());
    }
    if ("SALES_MANAGER".equals(user.roleCode())) {
      return jdbcTemplate.query(
          base
              + """
               where sales_user_id = ?
                  or sales_user_id in (select user_id from platform_users where manager_user_id = ?)
               order by case_id desc
              """,
          this::mapCase,
          user.userId(),
          user.userId());
    }
    return List.of();
  }

  public CaseRecord get(long caseId) {
    List<CaseRecord> records =
        jdbcTemplate.query(
            """
            select case_id, case_no, customer_id, customer_name, customer_contact_id, sales_user_id, status,
                   product_name, product_category, expected_quantity, expected_delivery_date,
                   expected_quantity_candidates, style_count,
                   expected_delivery_start_date, expected_delivery_end_date, sales_group,
                   created_at, updated_at
            from core_cases
            where case_id = ?
            """,
            this::mapCase,
            caseId);
    if (records.isEmpty()) {
      throw new IllegalArgumentException("Case not found: " + caseId);
    }
    return records.getFirst();
  }

  public CaseRecord getByNo(String caseNo) {
    List<CaseRecord> records =
        jdbcTemplate.query(
            """
            select case_id, case_no, customer_id, customer_name, customer_contact_id, sales_user_id, status,
                   product_name, product_category, expected_quantity, expected_delivery_date,
                   expected_quantity_candidates, style_count,
                   expected_delivery_start_date, expected_delivery_end_date, sales_group,
                   created_at, updated_at
            from core_cases
            where case_no = ?
            """,
            this::mapCase,
            caseNo);
    if (records.isEmpty()) {
      throw new IllegalArgumentException("Case not found: " + caseNo);
    }
    return records.getFirst();
  }

  public CaseRecord updateStatus(long caseId, CaseStatus status) {
    int updated =
        jdbcTemplate.update(
            "update core_cases set status = ?, updated_at = current_timestamp where case_id = ?",
            status.name(),
            caseId);
    if (updated == 0) {
      throw new IllegalArgumentException("Case not found: " + caseId);
    }
    return get(caseId);
  }

  public long nextHistoryId() {
    return jdbcTemplate.queryForObject(
        "select coalesce(max(history_id), 0) + 1 from core_case_status_history", Long.class);
  }

  public void appendHistory(CaseStatusHistory history) {
    jdbcTemplate.update(
        """
        insert into core_case_status_history
          (history_id, case_id, actor_user_id, from_status, to_status, reason,
           related_document_type, related_document_id, remark, operated_at)
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        history.historyId(),
        history.caseId(),
        history.actorUserId(),
        history.fromStatus() == null ? null : history.fromStatus().name(),
        history.toStatus().name(),
        history.reason(),
        history.relatedDocumentType(),
        history.relatedDocumentId(),
        history.remark(),
        Timestamp.from(history.operatedAt()));
  }

  private CaseRecord mapCase(ResultSet rs, int rowNum) throws SQLException {
    CaseStatus status = CaseStatus.fromStoredValue(rs.getString("status"));
    Date deliveryDate = rs.getDate("expected_delivery_date");
    Date deliveryStartDate = rs.getDate("expected_delivery_start_date");
    Date deliveryEndDate = rs.getDate("expected_delivery_end_date");
    return new CaseRecord(
        rs.getLong("case_id"),
        rs.getString("case_no"),
        nullableLong(rs, "customer_id"),
        rs.getString("customer_name"),
        nullableLong(rs, "customer_contact_id"),
        nullableLong(rs, "sales_user_id"),
        status,
        status.label(),
        rs.getString("product_name"),
        rs.getString("product_category"),
        nullableInteger(rs, "expected_quantity"),
        parseQuantities(rs.getString("expected_quantity_candidates")),
        nullableInteger(rs, "style_count"),
        deliveryDate == null ? null : deliveryDate.toLocalDate(),
        deliveryStartDate == null ? null : deliveryStartDate.toLocalDate(),
        deliveryEndDate == null ? null : deliveryEndDate.toLocalDate(),
        rs.getString("sales_group"),
        instant(rs, "created_at"),
        instant(rs, "updated_at"));
  }

  private static Long nullableLong(ResultSet rs, String column) throws SQLException {
    long value = rs.getLong(column);
    return rs.wasNull() ? null : value;
  }

  private static Integer nullableInteger(ResultSet rs, String column) throws SQLException {
    int value = rs.getInt(column);
    return rs.wasNull() ? null : value;
  }

  private static String serializeQuantities(List<Integer> values) {
    if (values == null || values.isEmpty()) {
      return null;
    }
    return values.stream()
        .filter(value -> value != null && value > 0)
        .distinct()
        .map(String::valueOf)
        .reduce((left, right) -> left + "," + right)
        .orElse(null);
  }

  private static List<Integer> parseQuantities(String value) {
    if (value == null || value.isBlank()) {
      return List.of();
    }
    List<Integer> quantities = new ArrayList<>();
    for (String segment : value.split(",")) {
      try {
        int quantity = Integer.parseInt(segment.trim());
        if (quantity > 0 && !quantities.contains(quantity)) {
          quantities.add(quantity);
        }
      } catch (NumberFormatException ignored) {
        // Ignore legacy malformed segments and return the valid quantities.
      }
    }
    return quantities;
  }

  private static Instant instant(ResultSet rs, String column) throws SQLException {
    Timestamp timestamp = rs.getTimestamp(column);
    return timestamp == null ? null : timestamp.toInstant();
  }
}
