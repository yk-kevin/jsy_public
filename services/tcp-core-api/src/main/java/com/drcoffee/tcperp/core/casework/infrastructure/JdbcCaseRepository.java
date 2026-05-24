package com.drcoffee.tcperp.core.casework.infrastructure;

import com.drcoffee.tcperp.common.domain.CaseStatus;
import com.drcoffee.tcperp.common.domain.CaseQuoteStatus;
import com.drcoffee.tcperp.common.security.CurrentUser;
import com.drcoffee.tcperp.core.casework.api.CaseListFilter;
import com.drcoffee.tcperp.core.casework.api.UpdateCaseRequest;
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
      Long productId,
      Long specTemplateId,
      Long salesUserId,
      String productName,
      String productCategory,
      Integer expectedQuantity,
      Integer actualQuantity,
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
          (case_id, case_no, customer_id, customer_name, customer_contact_id, product_id, spec_template_id, sales_user_id, case_type, status, quote_status, quote_round_no,
           product_name, product_category, expected_quantity, actual_quantity, expected_quantity_candidates, style_count, expected_delivery_date,
           expected_delivery_start_date, expected_delivery_end_date, sales_group)
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        id,
        caseNo,
        customerId,
        customerName,
        customerContactId,
        productId,
        specTemplateId,
        salesUserId,
        "NEW",
        status.name(),
        CaseQuoteStatus.FIRST_QUOTE_IN_PROGRESS.name(),
        1,
        productName,
        productCategory,
        expectedQuantity,
        actualQuantity,
        serializeQuantities(expectedQuantityCandidates),
        styleCount,
        expectedDeliveryDate == null ? null : Date.valueOf(expectedDeliveryDate),
        expectedDeliveryStartDate == null ? null : Date.valueOf(expectedDeliveryStartDate),
        expectedDeliveryEndDate == null ? null : Date.valueOf(expectedDeliveryEndDate),
        salesGroup);
    return get(id);
  }

  public List<CaseRecord> list(CurrentUser user) {
    return list(user, new CaseListFilter(null, null, null, null, null, null, null));
  }

  public List<CaseRecord> list(CurrentUser user, CaseListFilter filter) {
    QueryParts parts = scopedWhere(user, filter);
    return jdbcTemplate.query(
        caseSelect() + parts.where() + " order by c.case_id desc",
        this::mapCase,
        parts.args().toArray());
  }

  public CaseRecord get(long caseId) {
    List<CaseRecord> records =
        jdbcTemplate.query(
            caseSelect() + " where c.case_id = ?",
            this::mapCase,
            caseId);
    if (records.isEmpty()) {
      throw new IllegalArgumentException("案件が見つかりません: " + caseId);
    }
    return records.getFirst();
  }

  public CaseRecord getByNo(String caseNo) {
    List<CaseRecord> records =
        jdbcTemplate.query(
            caseSelect() + " where c.case_no = ?",
            this::mapCase,
            caseNo);
    if (records.isEmpty()) {
      throw new IllegalArgumentException("案件が見つかりません: " + caseNo);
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
      throw new IllegalArgumentException("案件が見つかりません: " + caseId);
    }
    return get(caseId);
  }

  public CaseRecord update(long caseId, UpdateCaseRequest request, CurrentUser user) {
    jdbcTemplate.update(
        """
        update core_cases
        set case_no = ?, customer_id = ?, customer_name = ?, customer_contact_id = ?,
            product_id = ?, spec_template_id = ?, sales_user_id = ?, product_name = ?, product_category = ?, expected_quantity = ?, actual_quantity = ?,
            expected_quantity_candidates = ?, style_count = ?, expected_delivery_date = ?,
            expected_delivery_start_date = ?, expected_delivery_end_date = ?, sales_group = ?,
            updated_at = current_timestamp
        where case_id = ?
        """,
        request.caseNo(),
        request.customerId(),
        request.customerName(),
        request.customerContactId(),
        request.productId(),
        request.specTemplateId(),
        request.salesUserId(),
        request.productName(),
        request.productCategory(),
        request.expectedQuantity(),
        request.actualQuantity(),
        serializeQuantities(request.expectedQuantityCandidates()),
        request.styleCount(),
        request.expectedDeliveryDate() == null ? null : Date.valueOf(request.expectedDeliveryDate()),
        request.expectedDeliveryStartDate() == null ? null : Date.valueOf(request.expectedDeliveryStartDate()),
        request.expectedDeliveryEndDate() == null ? null : Date.valueOf(request.expectedDeliveryEndDate()),
        request.salesGroup(),
        caseId);
    jdbcTemplate.update(
        """
        update quote_instructions
        set product_name = ?, expected_quantity = ?, requested_by = coalesce(?, requested_by), remark = coalesce(?, remark)
        where quote_instruction_id = (
          select quote_instruction_id from (
            select quote_instruction_id
            from quote_instructions
            where case_id = ?
            order by quote_instruction_id desc
            limit 1
          ) latest_instruction
        )
        """,
        request.productName(),
        request.expectedQuantity() == null ? 1 : request.expectedQuantity(),
        user == null ? request.salesUserId() : user.userId(),
        request.remark(),
        caseId);
    return get(caseId);
  }

  public CaseRecord updateActualQuantity(long caseId, Integer actualQuantity) {
    int updated =
        jdbcTemplate.update(
            "update core_cases set actual_quantity = ?, updated_at = current_timestamp where case_id = ?",
            actualQuantity,
            caseId);
    if (updated == 0) {
      throw new IllegalArgumentException("案件が見つかりません: " + caseId);
    }
    return get(caseId);
  }

  public CaseRecord syncProductionCostInputs(long caseId, Integer deliveryQuantity, Integer styleCount) {
    int updated =
        jdbcTemplate.update(
            """
            update core_cases
            set expected_quantity = ?,
                actual_quantity = ?,
                expected_quantity_candidates = ?,
                style_count = coalesce(?, style_count),
                updated_at = current_timestamp
            where case_id = ?
            """,
            deliveryQuantity,
            deliveryQuantity,
            String.valueOf(deliveryQuantity),
            styleCount,
            caseId);
    if (updated == 0) {
      throw new IllegalArgumentException("案件が見つかりません: " + caseId);
    }
    return get(caseId);
  }

  public CaseRecord copy(long caseId, CurrentUser user) {
    CaseRecord source = get(caseId);
    long id =
        jdbcTemplate.queryForObject(
            "select coalesce(max(case_id), 1000) + 1 from core_cases", Long.class);
    String caseNo = uniqueCopyCaseNo(source.caseNo(), id);
    Long salesUserId = user == null ? source.salesUserId() : user.userId();
    jdbcTemplate.update(
        """
        insert into core_cases
          (case_id, case_no, customer_id, customer_name, customer_contact_id, product_id, spec_template_id, sales_user_id, case_type, status, quote_status, quote_round_no,
           product_name, product_category, expected_quantity, actual_quantity, expected_quantity_candidates, style_count,
           expected_delivery_date, expected_delivery_start_date, expected_delivery_end_date, sales_group)
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        id,
        caseNo,
        source.customerId(),
        source.customerName(),
        source.customerContactId(),
        source.productId(),
        source.specTemplateId(),
        salesUserId,
        "NEW",
        CaseStatus.INQUIRY_DRAFT.name(),
        CaseQuoteStatus.FIRST_QUOTE_IN_PROGRESS.name(),
        1,
        source.productName(),
        source.productCategory(),
        source.expectedQuantity(),
        source.actualQuantity(),
        serializeQuantities(source.expectedQuantityCandidates()),
        source.styleCount(),
        source.expectedDeliveryDate() == null ? null : Date.valueOf(source.expectedDeliveryDate()),
        source.expectedDeliveryStartDate() == null ? null : Date.valueOf(source.expectedDeliveryStartDate()),
        source.expectedDeliveryEndDate() == null ? null : Date.valueOf(source.expectedDeliveryEndDate()),
        source.salesGroup());
    jdbcTemplate.update(
        """
        insert into quote_instructions (case_id, requested_by, product_name, expected_quantity, remark)
        select ?, ?, product_name, expected_quantity, concat('コピー元案件: ', ?,
          case when remark is null or remark = '' then '' else concat(' / ', remark) end)
        from quote_instructions
        where case_id = ?
        order by quote_instruction_id desc
        limit 1
        """,
        id,
        salesUserId,
        source.caseNo(),
        caseId);
    return get(id);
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
    CaseQuoteStatus quoteStatus = CaseQuoteStatus.fromStoredValue(rs.getString("quote_status"));
    Date deliveryDate = rs.getDate("expected_delivery_date");
    Date deliveryStartDate = rs.getDate("expected_delivery_start_date");
    Date deliveryEndDate = rs.getDate("expected_delivery_end_date");
    return new CaseRecord(
        rs.getLong("case_id"),
        rs.getString("case_no"),
        nullableLong(rs, "customer_id"),
        rs.getString("customer_name"),
        nullableLong(rs, "customer_contact_id"),
        nullableLong(rs, "product_id"),
        nullableLong(rs, "spec_template_id"),
        nullableLong(rs, "sales_user_id"),
        rs.getString("sales_user_name"),
        rs.getString("case_type"),
        nullableLong(rs, "source_case_id"),
        rs.getString("source_case_no"),
        nullableLong(rs, "reprint_root_case_id"),
        rs.getString("reprint_root_case_no"),
        nullableInteger(rs, "reprint_no"),
        status,
        status.label(),
        quoteStatus,
        quoteStatus == null ? null : quoteStatus.label(),
        nullableInteger(rs, "quote_round_no"),
        rs.getString("product_name"),
        rs.getString("product_category"),
        nullableInteger(rs, "expected_quantity"),
        nullableInteger(rs, "actual_quantity"),
        parseQuantities(rs.getString("expected_quantity_candidates")),
        nullableInteger(rs, "style_count"),
        deliveryDate == null ? null : deliveryDate.toLocalDate(),
        deliveryStartDate == null ? null : deliveryStartDate.toLocalDate(),
        deliveryEndDate == null ? null : deliveryEndDate.toLocalDate(),
        rs.getString("sales_group"),
        rs.getString("current_quote_version_no"),
        nullableInteger(rs, "quote_version_count"),
        rs.getString("latest_quote_no"),
        rs.getString("latest_proof_no"),
        nullableInteger(rs, "latest_proof_round_no"),
        nullableInteger(rs, "reproof_count"),
        rs.getBoolean("first_proof_done"),
        instant(rs, "created_at"),
        instant(rs, "updated_at"));
  }

  private String caseSelect() {
    return """
        select c.case_id, c.case_no, c.customer_id, c.customer_name, c.customer_contact_id,
               c.product_id, c.spec_template_id,
               c.sales_user_id, u.display_name as sales_user_name,
               coalesce(c.case_type, 'NEW') as case_type,
               c.source_case_id,
               source_case.case_no as source_case_no,
               c.reprint_root_case_id,
               reprint_root.case_no as reprint_root_case_no,
               c.reprint_no,
               c.status, c.quote_status, c.quote_round_no,
               c.product_name, c.product_category, c.expected_quantity, c.actual_quantity,
               c.expected_quantity_candidates, c.style_count, c.expected_delivery_date,
               c.expected_delivery_start_date, c.expected_delivery_end_date, c.sales_group,
               (select v.version_no
                  from quote_versions v
                 where v.case_id = c.case_id
                 order by case when v.status = '現行' then 0 else 1 end, v.quote_version_id desc
                 limit 1) as current_quote_version_no,
               (select count(*) from quote_versions v where v.case_id = c.case_id) as quote_version_count,
               (select d.quote_no
                  from quote_document_drafts d
                 where d.case_id = c.case_id and d.quote_no is not null
                 order by d.quote_draft_id desc
                 limit 1) as latest_quote_no,
               (select coalesce(max(p.round_no), 0)
                  from production_proof_requests p
                 where p.case_id = c.case_id) as latest_proof_round_no,
               (select p.management_no
                  from production_proof_requests p
                 where p.case_id = c.case_id
                 order by p.round_no desc, p.proof_request_id desc
                 limit 1) as latest_proof_no,
               (select count(*)
                  from production_proof_requests p
                 where p.case_id = c.case_id and p.round_no > 1) as reproof_count,
               exists(
                 select 1
                 from production_proof_requests p
                 where p.case_id = c.case_id and p.round_no = 1
                   and p.status <> 'PROOF_REQUEST_CREATED'
               ) as first_proof_done,
               c.created_at, c.updated_at
        from core_cases c
        left join platform_users u on u.user_id = c.sales_user_id
        left join core_cases source_case on source_case.case_id = c.source_case_id
        left join core_cases reprint_root on reprint_root.case_id = c.reprint_root_case_id
        """;
  }

  private QueryParts scopedWhere(CurrentUser user, CaseListFilter filter) {
    List<String> conditions = new ArrayList<>();
    List<Object> args = new ArrayList<>();
    String role = user == null ? "ADMIN" : user.roleCode();
    if ("SALES".equals(role)) {
      conditions.add("c.sales_user_id = ?");
      args.add(user.userId());
    } else if ("SALES_MANAGER".equals(role)) {
      conditions.add(
          "(c.sales_user_id = ? or c.sales_user_id in (select user_id from platform_users where manager_user_id = ?))");
      args.add(user.userId());
      args.add(user.userId());
    } else if (!"ADMIN".equals(role)) {
      conditions.add("1 = 0");
    }

    if (filter != null) {
      addStatusGroup(conditions, filter.statusGroup());
      addCaseStatus(conditions, args, filter.caseStatus());
      if (hasText(filter.caseNo())) {
        conditions.add("lower(c.case_no) like ?");
        args.add("%" + filter.caseNo().trim().toLowerCase() + "%");
      }
      if (hasText(filter.customer())) {
        conditions.add("lower(c.customer_name) like ?");
        args.add("%" + filter.customer().trim().toLowerCase() + "%");
      }
      if (filter.deliveryStart() != null && filter.deliveryEnd() != null) {
        conditions.add(
            "coalesce(c.expected_delivery_end_date, c.expected_delivery_date, c.expected_delivery_start_date) >= ?");
        conditions.add(
            "coalesce(c.expected_delivery_start_date, c.expected_delivery_date, c.expected_delivery_end_date) <= ?");
        args.add(Date.valueOf(filter.deliveryStart()));
        args.add(Date.valueOf(filter.deliveryEnd()));
      }
      if (filter.salesUserId() != null && ("ADMIN".equals(role) || "SALES_MANAGER".equals(role))) {
        conditions.add("c.sales_user_id = ?");
        args.add(filter.salesUserId());
      }
    }
    return new QueryParts(
        conditions.isEmpty() ? "" : " where " + String.join(" and ", conditions), args);
  }

  private static void addStatusGroup(List<String> conditions, String statusGroup) {
    if (!hasText(statusGroup)) {
      return;
    }
    switch (statusGroup) {
      case "inProgress" ->
          conditions.add("c.status not in ('COMPLETED', 'LOST_OR_CANCELLED')");
      case "estimatePending" ->
          conditions.add("c.status in ('WAITING_ESTIMATE', 'ESTIMATE_PENDING_APPROVAL')");
      case "proofing" ->
          conditions.add("(c.status like 'PROOF%' or c.status like 'PLATEMAKING%' or c.status = 'REPROOF_REQUIRED')");
      case "finalEstimatePending" ->
          conditions.add("c.status in ('WAITING_FINAL_ESTIMATE', 'FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK')");
      case "plateReleasePending" ->
          conditions.add(
              """
              c.status in (
                'WAITING_PLATE_RELEASE',
                'PLATE_RELEASED_BOM_LOCKED',
                'WAITING_PRODUCTION_ORDER',
                'PRODUCTION_INSTRUCTION_SENT',
                'PRODUCTION_IN_PROGRESS',
                'PRODUCTION_COMPLETED',
                'SHIPPED',
                'RECEIVED',
                'WAITING_PURCHASE_POSTING',
                'WAITING_FINAL_ESTIMATE',
                'FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK',
                'CUSTOMER_ORDER_NOT_RECEIVED',
                'SALES_DATA_NOT_IMPORTED',
                'POSTED',
                'COMPLETED'
              )
              or exists (
                select 1
                from production_delivery_packages p
                where p.case_id = c.case_id and p.active_marker = 'CURRENT'
              )
              """);
      case "productionContact" ->
          conditions.add(
              "c.status in ('WAITING_PLATE_RELEASE', 'PLATE_RELEASED_BOM_LOCKED', 'WAITING_PRODUCTION_ORDER', 'PRODUCTION_INSTRUCTION_SENT')");
      case "productionInProgress" ->
          conditions.add("c.status = 'PRODUCTION_IN_PROGRESS'");
      case "productionCompleted" ->
          conditions.add(
              "c.status in ('PRODUCTION_COMPLETED', 'SHIPPED', 'RECEIVED', 'WAITING_PURCHASE_POSTING', 'WAITING_FINAL_ESTIMATE')");
      case "finalQuote" ->
          conditions.add(
              "c.status in ('FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK', 'CUSTOMER_ORDER_NOT_RECEIVED', 'SALES_DATA_NOT_IMPORTED')");
      case "posted" ->
          conditions.add("c.status in ('POSTED', 'COMPLETED')");
      case "productionPending" ->
          conditions.add(
              "c.status in ('WAITING_PRODUCTION_ORDER', 'PRODUCTION_INSTRUCTION_SENT', 'PRODUCTION_IN_PROGRESS', 'PRODUCTION_COMPLETED')");
      case "shipmentPending" ->
          conditions.add("c.status in ('PRODUCTION_COMPLETED', 'SHIPPED')");
      case "purchaseReceivingPending" ->
          conditions.add("c.status in ('SHIPPED', 'RECEIVED', 'WAITING_PURCHASE_POSTING')");
      case "customerOrderPending" -> conditions.add("c.status = 'CUSTOMER_ORDER_NOT_RECEIVED'");
      case "salesDataPending" -> conditions.add("c.status = 'SALES_DATA_NOT_IMPORTED'");
      default -> {}
    }
  }

  private static void addCaseStatus(List<String> conditions, List<Object> args, String caseStatus) {
    if (!hasText(caseStatus)) {
      return;
    }
    CaseStatus.valueOf(caseStatus);
    conditions.add("c.status = ?");
    args.add(caseStatus);
  }

  private static boolean hasText(String value) {
    return value != null && !value.isBlank();
  }

  private String uniqueCopyCaseNo(String sourceCaseNo, long id) {
    String base = (sourceCaseNo == null || sourceCaseNo.isBlank() ? "CASE" : sourceCaseNo) + "-COPY-" + id;
    Integer exists =
        jdbcTemplate.queryForObject(
            "select count(*) from core_cases where case_no = ?", Integer.class, base);
    return exists == null || exists == 0 ? base : base + "-" + System.currentTimeMillis();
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

  private record QueryParts(String where, List<Object> args) {}
}
