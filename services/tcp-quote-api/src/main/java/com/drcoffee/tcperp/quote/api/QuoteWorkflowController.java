package com.drcoffee.tcperp.quote.api;

import com.drcoffee.tcperp.common.security.CurrentUser;
import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/quote/v1")
class QuoteWorkflowController {
  private final JdbcTemplate jdbcTemplate;
  private final QuotePdfService pdfService;

  QuoteWorkflowController(JdbcTemplate jdbcTemplate, QuotePdfService pdfService) {
    this.jdbcTemplate = jdbcTemplate;
    this.pdfService = pdfService;
  }

  @GetMapping("/cases/{caseId}/estimate-detail")
  EstimateDetailDto estimateDetail(@PathVariable("caseId") long caseId, CurrentUser user) {
    CaseBriefDto brief = caseBrief(caseId);
    QuoteVersionDto current = currentVersion(caseId);
    return new EstimateDetailDto(
        brief,
        versions(caseId),
        current,
        tiers(current.quoteVersionId()),
        canViewCosts(user) ? costs(current.quoteVersionId()) : List.of(),
        quoteDocuments(caseId),
        feedback(caseId));
  }

  @PostMapping("/quote-feedback")
  @ResponseStatus(HttpStatus.CREATED)
  EstimateDetailDto registerQuoteFeedback(@RequestBody QuoteFeedbackInput input, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    jdbcTemplate.update(
        """
        insert into quote_customer_feedback
          (case_id, quote_document_id, decision, comment, registered_by)
        values (?, ?, ?, ?, ?)
        """,
        input.caseId(),
        input.quoteDocumentId(),
        input.decision(),
        input.comment(),
        user == null ? null : user.userId());
    if ("sample".equals(input.decision())) {
      updateCaseStatus(input.caseId(), "WAITING_ARTWORK", "概算確認・サンプル作成へ");
    } else if ("change".equals(input.decision())) {
      duplicateLatestVersion(input.caseId(), user == null ? "営業" : user.displayName());
      updateCaseStatus(input.caseId(), "SPEC_CHANGE_RECALCULATION", "数量/条件変更");
    } else if ("lost".equals(input.decision())) {
      updateCaseStatus(input.caseId(), "LOST_OR_CANCELLED", "拒否/保留");
    }
    return estimateDetail(input.caseId(), user);
  }

  @PostMapping("/quote-documents/{quoteDocumentId}/pdf")
  BusinessFileDto generateQuotePdf(
      @PathVariable("quoteDocumentId") long quoteDocumentId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    QuoteDocumentPdfData data = quoteDocumentPdfData(quoteDocumentId);
    BigDecimal tax = data.totalAmount().multiply(BigDecimal.valueOf(0.1));
    BigDecimal total = data.totalAmount().add(tax);
    List<String> lines = new ArrayList<>();
    lines.add("見積番号: " + quoteDocumentId);
    lines.add("見積日: " + LocalDate.now());
    lines.add("顧客名: " + data.customerName());
    lines.add("商品名: " + data.productName());
    lines.add("数量档: " + defaultString(data.quantity() == null ? null : data.quantity().toString(), "-"));
    lines.add("単価: " + money(data.unitPrice()));
    lines.add("金額: " + money(data.totalAmount()));
    lines.add("小計: " + money(data.totalAmount()));
    lines.add("消費税: " + money(tax));
    lines.add("合計: " + money(total));
    lines.add("納期: " + defaultString(data.deliveryDate(), "-"));
    lines.add("支払条件: " + defaultString(data.paymentTerms(), "-"));
    lines.add("有効期限: " + LocalDate.now().plusDays(30));
    lines.add("備考: " + defaultString(data.remark(), "概算見積です"));
    byte[] pdf = pdfService.generate("御見積書（概算）", lines);
    String fileName = "見積書_概算_%s.pdf".formatted(quoteDocumentId);
    return insertBusinessFile(
        "estimate_quote",
        String.valueOf(quoteDocumentId),
        data.caseId(),
        "quote_pdf",
        fileName,
        pdf.length,
        user,
        "概算見積書 PDF 生成");
  }

  @GetMapping("/cases/{caseId}/final-estimate")
  FinalEstimateDto finalEstimate(@PathVariable("caseId") long caseId) {
    return jdbcTemplate.queryForObject(
        """
        select f.final_estimate_id, f.case_id, c.case_no, c.customer_name, c.product_name,
               f.production_route, f.shipping_scheduled_date, f.status, f.final_quantity,
               f.unit_price, f.subtotal_amount, f.tax_amount, f.total_amount, f.remark
        from quote_final_estimates f
        join core_cases c on c.case_id = f.case_id
        where f.case_id = ?
        order by f.final_estimate_id desc
        limit 1
        """,
        this::finalEstimate,
        caseId);
  }

  @PostMapping("/final-estimates/{finalEstimateId}/send")
  FinalEstimateDto sendFinalEstimate(@PathVariable("finalEstimateId") long finalEstimateId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    jdbcTemplate.update(
        "update quote_final_estimates set status = '顧客確認待ち', updated_at = current_timestamp where final_estimate_id = ?",
        finalEstimateId);
    Long caseId =
        jdbcTemplate.queryForObject(
            "select case_id from quote_final_estimates where final_estimate_id = ?",
            Long.class,
            finalEstimateId);
    updateCaseStatus(caseId, "FINAL_ESTIMATE_PENDING_CUSTOMER_FEEDBACK", "最終見積送信");
    return finalEstimate(caseId);
  }

  @PostMapping("/final-quotes/{caseId}/pdf")
  BusinessFileDto generateFinalQuotePdf(@PathVariable("caseId") long caseId, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    FinalQuotePdfData data = finalQuotePdfData(caseId);
    List<String> lines = new ArrayList<>();
    lines.add("案件番号: " + data.caseNo());
    lines.add("見積日: " + LocalDate.now());
    lines.add("顧客名: " + data.customerName());
    lines.add("商品名: " + data.productName());
    lines.add("最終数量: " + data.finalQuantity());
    lines.add("単価: " + money(data.unitPrice()));
    lines.add("金額: " + money(data.subtotalAmount()));
    lines.add("消費税: " + money(data.taxAmount()));
    lines.add("合計: " + money(data.totalAmount()));
    lines.add("出荷日: " + defaultString(data.shippingScheduledDate(), "-"));
    lines.add("納品先: " + defaultString(data.deliveryDestination(), data.customerName()));
    lines.add("支払条件: " + defaultString(data.paymentTerms(), "-"));
    lines.add("備考: " + defaultString(data.remark(), "最終見積です"));
    byte[] pdf = pdfService.generate("最終御見積書", lines);
    String fileName = "最終見積_%s.pdf".formatted(data.caseNo());
    return insertBusinessFile(
        "final_quote",
        String.valueOf(caseId),
        caseId,
        "final_quote_pdf",
        fileName,
        pdf.length,
        user,
        "最終見積 PDF 生成");
  }

  @PostMapping("/final-feedback")
  @ResponseStatus(HttpStatus.CREATED)
  FinalEstimateDto registerFinalFeedback(@RequestBody FinalFeedbackInput input, CurrentUser user) {
    requireRole(user, "ADMIN", "SALES", "SALES_MANAGER");
    jdbcTemplate.update(
        """
        insert into quote_final_feedback
          (final_estimate_id, case_id, decision, comment, registered_by)
        values (?, ?, ?, ?, ?)
        """,
        input.finalEstimateId(),
        input.caseId(),
        input.decision(),
        input.comment(),
        user == null ? null : user.userId());
    if ("confirmed".equals(input.decision())) {
      updateCaseStatus(input.caseId(), "CUSTOMER_ORDER_NOT_RECEIVED", "最終見積確認");
    } else if ("hold".equals(input.decision())) {
      updateCaseStatus(input.caseId(), "LOST_OR_CANCELLED", "最終見積拒否/保留");
    }
    return finalEstimate(input.caseId());
  }

  private CaseBriefDto caseBrief(long caseId) {
    return jdbcTemplate.queryForObject(
        """
        select case_id, case_no, customer_name, product_name, product_category, status,
               expected_quantity, expected_delivery_date
        from core_cases
        where case_id = ?
        """,
        (rs, rowNum) ->
            new CaseBriefDto(
                rs.getLong("case_id"),
                rs.getString("case_no"),
                rs.getString("customer_name"),
                rs.getString("product_name"),
                rs.getString("product_category"),
                rs.getString("status"),
                rs.getObject("expected_quantity", Integer.class),
                rs.getDate("expected_delivery_date") == null
                    ? null
                    : rs.getDate("expected_delivery_date").toLocalDate().toString()),
        caseId);
  }

  private List<QuoteVersionDto> versions(long caseId) {
    return jdbcTemplate.query(
        """
        select quote_version_id, version_no, status, changed_by, change_summary, created_at
        from quote_versions
        where case_id = ?
        order by quote_version_id desc
        """,
        this::version,
        caseId);
  }

  private QuoteVersionDto currentVersion(long caseId) {
    List<QuoteVersionDto> records = versions(caseId);
    if (records.isEmpty()) {
      KeyHolder keyHolder = new GeneratedKeyHolder();
      jdbcTemplate.update(
          connection -> {
            var statement =
                connection.prepareStatement(
                    """
                    insert into quote_versions
                      (case_id, version_no, status, changed_by, change_summary)
                    values (?, 'V1.0', '現行', 'system', '初回自動作成')
                    """,
                    Statement.RETURN_GENERATED_KEYS);
            statement.setLong(1, caseId);
            return statement;
          },
          keyHolder);
      return versions(caseId).getFirst();
    }
    return records.stream().filter(v -> "現行".equals(v.status())).findFirst().orElse(records.getFirst());
  }

  private List<QuantityTierDto> tiers(long quoteVersionId) {
    return jdbcTemplate.query(
        """
        select quantity_tier_id, quantity, unit_price, amount, previous_diff_rate
        from quote_quantity_tiers
        where quote_version_id = ?
        order by quantity
        """,
        (rs, rowNum) ->
            new QuantityTierDto(
                rs.getLong("quantity_tier_id"),
                rs.getInt("quantity"),
                rs.getBigDecimal("unit_price"),
                rs.getBigDecimal("amount"),
                rs.getString("previous_diff_rate")),
        quoteVersionId);
  }

  private List<CostItemDto> costs(long quoteVersionId) {
    return jdbcTemplate.query(
        """
        select cost_item_id, item_category, vendor_name, amount, note
        from quote_cost_items
        where quote_version_id = ?
        order by sort_order, cost_item_id
        """,
        (rs, rowNum) ->
            new CostItemDto(
                rs.getLong("cost_item_id"),
                rs.getString("item_category"),
                rs.getString("vendor_name"),
                rs.getBigDecimal("amount"),
                rs.getString("note")),
        quoteVersionId);
  }

  private List<QuoteDocumentDto> quoteDocuments(long caseId) {
    return jdbcTemplate.query(
        """
        select quote_document_id, case_id, customer_name, product_name, quantity, unit_price,
               total_amount, status, confirmation_token, remark, created_at
        from quote_documents
        where case_id = ?
        order by quote_document_id desc
        """,
        (rs, rowNum) ->
            new QuoteDocumentDto(
                rs.getLong("quote_document_id"),
                rs.getLong("case_id"),
                rs.getString("customer_name"),
                rs.getString("product_name"),
                rs.getObject("quantity", Integer.class),
                rs.getBigDecimal("unit_price"),
                rs.getBigDecimal("total_amount"),
                rs.getString("status"),
                rs.getString("confirmation_token"),
                rs.getString("remark")),
        caseId);
  }

  private List<FeedbackDto> feedback(long caseId) {
    return jdbcTemplate.query(
        """
        select feedback_id, decision, comment, registered_at
        from quote_customer_feedback
        where case_id = ?
        order by feedback_id desc
        """,
        (rs, rowNum) ->
            new FeedbackDto(
                rs.getLong("feedback_id"),
                rs.getString("decision"),
                rs.getString("comment"),
                rs.getTimestamp("registered_at").toLocalDateTime().toString()),
        caseId);
  }

  private QuoteDocumentPdfData quoteDocumentPdfData(long quoteDocumentId) {
    return jdbcTemplate.queryForObject(
        """
        select d.quote_document_id, d.case_id, d.customer_name, d.product_name,
               d.quantity, d.unit_price, d.total_amount, d.remark,
               c.expected_delivery_date, cust.payment_terms
        from quote_documents d
        join core_cases c on c.case_id = d.case_id
        left join platform_customers cust on cust.customer_id = c.customer_id
        where d.quote_document_id = ?
        """,
        (rs, rowNum) ->
            new QuoteDocumentPdfData(
                rs.getLong("quote_document_id"),
                rs.getLong("case_id"),
                rs.getString("customer_name"),
                rs.getString("product_name"),
                rs.getObject("quantity", Integer.class),
                rs.getBigDecimal("unit_price"),
                rs.getBigDecimal("total_amount"),
                rs.getDate("expected_delivery_date") == null
                    ? null
                    : rs.getDate("expected_delivery_date").toLocalDate().toString(),
                rs.getString("payment_terms"),
                rs.getString("remark")),
        quoteDocumentId);
  }

  private FinalQuotePdfData finalQuotePdfData(long caseId) {
    return jdbcTemplate.queryForObject(
        """
        select f.final_estimate_id, f.case_id, c.case_no, c.customer_name, c.product_name,
               f.final_quantity, f.unit_price, f.subtotal_amount, f.tax_amount,
               f.total_amount, f.shipping_scheduled_date, cust.payment_terms,
               cust.delivery_destination_short_name, f.remark
        from quote_final_estimates f
        join core_cases c on c.case_id = f.case_id
        left join platform_customers cust on cust.customer_id = c.customer_id
        where f.case_id = ?
        order by f.final_estimate_id desc
        limit 1
        """,
        (rs, rowNum) ->
            new FinalQuotePdfData(
                rs.getLong("final_estimate_id"),
                rs.getLong("case_id"),
                rs.getString("case_no"),
                rs.getString("customer_name"),
                rs.getString("product_name"),
                rs.getInt("final_quantity"),
                rs.getBigDecimal("unit_price"),
                rs.getBigDecimal("subtotal_amount"),
                rs.getBigDecimal("tax_amount"),
                rs.getBigDecimal("total_amount"),
                rs.getDate("shipping_scheduled_date") == null
                    ? null
                    : rs.getDate("shipping_scheduled_date").toLocalDate().toString(),
                rs.getString("delivery_destination_short_name"),
                rs.getString("payment_terms"),
                rs.getString("remark")),
        caseId);
  }

  private BusinessFileDto insertBusinessFile(
      String bizType,
      String bizId,
      long caseId,
      String fileType,
      String fileName,
      long fileSize,
      CurrentUser user,
      String remark) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          var statement =
              connection.prepareStatement(
                  """
                  insert into business_files
                    (biz_type, biz_id, case_id, file_type, file_name, file_url, file_size,
                     mime_type, storage_provider, storage_key, uploaded_by, remark)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  Statement.RETURN_GENERATED_KEYS);
          statement.setString(1, bizType);
          statement.setString(2, bizId);
          statement.setLong(3, caseId);
          statement.setString(4, fileType);
          statement.setString(5, fileName);
          statement.setString(6, null);
          statement.setLong(7, fileSize);
          statement.setString(8, "application/pdf");
          statement.setString(9, "generated");
          statement.setString(10, null);
          statement.setObject(11, user == null ? null : user.userId());
          statement.setString(12, remark);
          return statement;
        },
        keyHolder);
    return getBusinessFile(keyHolder.getKey().longValue());
  }

  private BusinessFileDto getBusinessFile(long fileId) {
    return jdbcTemplate.queryForObject(
        """
        select id, biz_type, biz_id, case_id, file_type, file_name, file_url, file_size,
               mime_type, storage_provider, storage_key, uploaded_by, uploaded_at, remark
        from business_files
        where id = ?
        """,
        (rs, rowNum) ->
            new BusinessFileDto(
                rs.getLong("id"),
                rs.getString("biz_type"),
                rs.getString("biz_id"),
                rs.getObject("case_id", Long.class),
                rs.getString("file_type"),
                rs.getString("file_name"),
                rs.getString("file_url"),
                rs.getObject("file_size", Long.class),
                rs.getString("mime_type"),
                rs.getString("storage_provider"),
                rs.getString("storage_key"),
                rs.getObject("uploaded_by", Long.class),
                rs.getTimestamp("uploaded_at") == null ? null : rs.getTimestamp("uploaded_at").toLocalDateTime().toString(),
                rs.getString("remark")),
        fileId);
  }

  private QuoteVersionDto version(ResultSet rs, int rowNum) throws SQLException {
    return new QuoteVersionDto(
        rs.getLong("quote_version_id"),
        rs.getString("version_no"),
        rs.getString("status"),
        rs.getString("changed_by"),
        rs.getString("change_summary"),
        rs.getTimestamp("created_at").toLocalDateTime().toString());
  }

  private FinalEstimateDto finalEstimate(ResultSet rs, int rowNum) throws SQLException {
    return new FinalEstimateDto(
        rs.getLong("final_estimate_id"),
        rs.getLong("case_id"),
        rs.getString("case_no"),
        rs.getString("customer_name"),
        rs.getString("product_name"),
        rs.getString("production_route"),
        rs.getDate("shipping_scheduled_date") == null
            ? null
            : rs.getDate("shipping_scheduled_date").toLocalDate().toString(),
        rs.getString("status"),
        rs.getInt("final_quantity"),
        rs.getBigDecimal("unit_price"),
        rs.getBigDecimal("subtotal_amount"),
        rs.getBigDecimal("tax_amount"),
        rs.getBigDecimal("total_amount"),
        rs.getString("remark"));
  }

  private void duplicateLatestVersion(long caseId, String actor) {
    QuoteVersionDto latest = currentVersion(caseId);
    jdbcTemplate.update("update quote_versions set status = '履歴' where case_id = ?", caseId);
    jdbcTemplate.update(
        """
        insert into quote_versions (case_id, version_no, status, changed_by, change_summary)
        values (?, 'V2.0', '作成中', ?, '顧客条件変更案として複製')
        """,
        caseId,
        actor);
    Long newVersionId = jdbcTemplate.queryForObject("select max(quote_version_id) from quote_versions where case_id = ?", Long.class, caseId);
    jdbcTemplate.update(
        """
        insert into quote_quantity_tiers
          (quote_version_id, case_id, quantity, unit_price, amount, previous_diff_rate)
        select ?, case_id, quantity, unit_price, amount, previous_diff_rate
        from quote_quantity_tiers
        where quote_version_id = ?
        """,
        newVersionId,
        latest.quoteVersionId());
    jdbcTemplate.update(
        """
        insert into quote_cost_items
          (quote_version_id, case_id, item_category, vendor_name, amount, note, sort_order)
        select ?, case_id, item_category, vendor_name, amount, note, sort_order
        from quote_cost_items
        where quote_version_id = ?
        """,
        newVersionId,
        latest.quoteVersionId());
  }

  private void updateCaseStatus(Long caseId, String status, String action) {
    jdbcTemplate.update(
        "update core_cases set status = ?, updated_at = current_timestamp where case_id = ?",
        status,
        caseId);
    jdbcTemplate.update(
        """
        insert into core_business_activities (case_id, actor_name, action_text, activity_type, color)
        values (?, 'QuoteFlow', ?, 'QUOTE', 'blue')
        """,
        caseId,
        action);
  }

  private static String money(BigDecimal amount) {
    return amount == null ? "-" : "¥" + amount.toPlainString();
  }

  private static String defaultString(String value, String fallback) {
    return value == null || value.isBlank() ? fallback : value;
  }

  private boolean canViewCosts(CurrentUser user) {
    return hasRole(user, "ADMIN", "SALES_MANAGER");
  }

  private void requireRole(CurrentUser user, String... roles) {
    if (hasRole(user, roles)) {
      return;
    }
    throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Forbidden");
  }

  private boolean hasRole(CurrentUser user, String... roles) {
    String role = user == null ? null : user.roleCode();
    for (String allowed : roles) {
      if (allowed.equals(role)) {
        return true;
      }
    }
    return false;
  }

  record EstimateDetailDto(
      CaseBriefDto caseBrief,
      List<QuoteVersionDto> versions,
      QuoteVersionDto currentVersion,
      List<QuantityTierDto> quantityTiers,
      List<CostItemDto> costItems,
      List<QuoteDocumentDto> quoteDocuments,
      List<FeedbackDto> feedback) {}

  record CaseBriefDto(
      long caseId,
      String caseNo,
      String customerName,
      String productName,
      String productCategory,
      String status,
      Integer expectedQuantity,
      String expectedDeliveryDate) {}

  record QuoteVersionDto(
      long quoteVersionId,
      String versionNo,
      String status,
      String changedBy,
      String changeSummary,
      String createdAt) {}

  record QuantityTierDto(
      long quantityTierId, int quantity, BigDecimal unitPrice, BigDecimal amount, String previousDiffRate) {}

  record CostItemDto(long costItemId, String itemCategory, String vendorName, BigDecimal amount, String note) {}

  record QuoteDocumentDto(
      long quoteDocumentId,
      long caseId,
      String customerName,
      String productName,
      Integer quantity,
      BigDecimal unitPrice,
      BigDecimal totalAmount,
      String status,
      String confirmationToken,
      String remark) {}

  record FeedbackDto(long feedbackId, String decision, String comment, String registeredAt) {}

  record QuoteFeedbackInput(Long caseId, Long quoteDocumentId, String decision, String comment) {}

  record QuoteDocumentPdfData(
      long quoteDocumentId,
      long caseId,
      String customerName,
      String productName,
      Integer quantity,
      BigDecimal unitPrice,
      BigDecimal totalAmount,
      String deliveryDate,
      String paymentTerms,
      String remark) {}

  record FinalEstimateDto(
      long finalEstimateId,
      long caseId,
      String caseNo,
      String customerName,
      String productName,
      String productionRoute,
      String shippingScheduledDate,
      String status,
      int finalQuantity,
      BigDecimal unitPrice,
      BigDecimal subtotalAmount,
      BigDecimal taxAmount,
      BigDecimal totalAmount,
      String remark) {}

  record FinalFeedbackInput(Long finalEstimateId, Long caseId, String decision, String comment) {}

  record FinalQuotePdfData(
      long finalEstimateId,
      long caseId,
      String caseNo,
      String customerName,
      String productName,
      int finalQuantity,
      BigDecimal unitPrice,
      BigDecimal subtotalAmount,
      BigDecimal taxAmount,
      BigDecimal totalAmount,
      String shippingScheduledDate,
      String deliveryDestination,
      String paymentTerms,
      String remark) {}

  record BusinessFileDto(
      long id,
      String bizType,
      String bizId,
      Long caseId,
      String fileType,
      String fileName,
      String fileUrl,
      Long fileSize,
      String mimeType,
      String storageProvider,
      String storageKey,
      Long uploadedBy,
      String uploadedAt,
      String remark) {}
}
