package com.drcoffee.tcperp.quote.infrastructure;

import com.drcoffee.tcperp.quote.api.CostCalculationRequest;
import com.drcoffee.tcperp.quote.api.CreateQuoteDocumentRequest;
import com.drcoffee.tcperp.quote.api.QuoteInstructionRequest;
import com.drcoffee.tcperp.quote.domain.CostCalculation;
import com.drcoffee.tcperp.quote.domain.QuoteConfirmation;
import com.drcoffee.tcperp.quote.domain.QuoteConfirmationDecision;
import com.drcoffee.tcperp.quote.domain.QuoteDocument;
import com.drcoffee.tcperp.quote.domain.QuoteInstruction;
import com.drcoffee.tcperp.quote.domain.QuoteStatus;
import java.math.BigDecimal;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcQuoteRepository {
  private final JdbcTemplate jdbcTemplate;

  public JdbcQuoteRepository(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  public QuoteInstruction createInstruction(QuoteInstructionRequest request) {
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          PreparedStatement statement =
              connection.prepareStatement(
                  """
                  insert into quote_instructions
                    (case_id, requested_by, product_name, expected_quantity, remark)
                  values (?, ?, ?, ?, ?)
                  """,
                  new String[] {"quote_instruction_id"});
          statement.setLong(1, request.caseId());
          setNullableLong(statement, 2, request.requestedBy());
          statement.setString(3, request.productName());
          statement.setInt(4, request.expectedQuantity());
          statement.setString(5, request.remark());
          return statement;
        },
        keyHolder);
    return getInstruction(keyHolder.getKey().longValue());
  }

  public List<QuoteInstruction> listInstructionsByCase(long caseId) {
    return jdbcTemplate.query(
        """
        select quote_instruction_id, case_id, requested_by, product_name,
               expected_quantity, remark, created_at
        from quote_instructions
        where case_id = ?
        order by quote_instruction_id desc
        """,
        this::mapInstruction,
        caseId);
  }

  public QuoteInstruction getInstruction(long quoteInstructionId) {
    List<QuoteInstruction> records =
        jdbcTemplate.query(
            """
            select quote_instruction_id, case_id, requested_by, product_name,
                   expected_quantity, remark, created_at
            from quote_instructions
            where quote_instruction_id = ?
            """,
            this::mapInstruction,
            quoteInstructionId);
    if (records.isEmpty()) {
      throw new IllegalArgumentException("Quote instruction not found: " + quoteInstructionId);
    }
    return records.getFirst();
  }

  public CostCalculation createCostCalculation(
      CostCalculationRequest request,
      BigDecimal salesAmount,
      BigDecimal grossProfit,
      BigDecimal grossMarginRate,
      QuoteStatus status) {
    getInstruction(request.quoteInstructionId());
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          PreparedStatement statement =
              connection.prepareStatement(
                  """
                  insert into quote_cost_calculations
                    (case_id, quote_instruction_id, quantity_tier, sales_unit_price,
                     sales_amount, cost_total, gross_profit, gross_margin_rate, status)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  new String[] {"cost_calc_id"});
          statement.setLong(1, request.caseId());
          statement.setLong(2, request.quoteInstructionId());
          statement.setInt(3, request.quantityTier());
          statement.setBigDecimal(4, request.salesUnitPrice());
          statement.setBigDecimal(5, salesAmount);
          statement.setBigDecimal(6, request.costTotal());
          statement.setBigDecimal(7, grossProfit);
          statement.setBigDecimal(8, grossMarginRate);
          statement.setString(9, status.name());
          return statement;
        },
        keyHolder);
    return getCostCalculation(keyHolder.getKey().longValue());
  }

  public CostCalculation getCostCalculation(long costCalculationId) {
    List<CostCalculation> records =
        jdbcTemplate.query(
            """
            select cost_calc_id, case_id, quote_instruction_id, quantity_tier, sales_unit_price,
                   sales_amount, cost_total, gross_profit, gross_margin_rate, status, created_at
            from quote_cost_calculations
            where cost_calc_id = ?
            """,
            this::mapCalculation,
            costCalculationId);
    if (records.isEmpty()) {
      throw new IllegalArgumentException("Cost calculation not found: " + costCalculationId);
    }
    return records.getFirst();
  }

  public List<CostCalculation> listCostCalculationsByCase(long caseId) {
    return jdbcTemplate.query(
        """
        select cost_calc_id, case_id, quote_instruction_id, quantity_tier, sales_unit_price,
               sales_amount, cost_total, gross_profit, gross_margin_rate, status, created_at
        from quote_cost_calculations
        where case_id = ?
        order by cost_calc_id desc
        """,
        this::mapCalculation,
        caseId);
  }

  public QuoteDocument createQuoteDocument(
      CreateQuoteDocumentRequest request, String token, QuoteStatus status) {
    getCostCalculation(request.costCalculationId());
    KeyHolder keyHolder = new GeneratedKeyHolder();
    jdbcTemplate.update(
        connection -> {
          PreparedStatement statement =
              connection.prepareStatement(
                  """
                  insert into quote_documents
                    (case_id, cost_calc_id, customer_name, product_name, spec_summary,
                     quantity, unit_price, total_amount, status, confirmation_token, remark)
                  values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                  """,
                  new String[] {"quote_document_id"});
          statement.setLong(1, request.caseId());
          statement.setLong(2, request.costCalculationId());
          statement.setString(3, request.customerName());
          statement.setString(4, request.productName());
          statement.setString(5, request.specSummary());
          setNullableInteger(statement, 6, request.quantity());
          statement.setBigDecimal(7, request.unitPrice());
          statement.setBigDecimal(8, request.totalAmount());
          statement.setString(9, status.name());
          statement.setString(10, token);
          statement.setString(11, request.remark());
          return statement;
        },
        keyHolder);
    return getQuoteDocument(keyHolder.getKey().longValue());
  }

  public QuoteDocument getQuoteDocument(long quoteDocumentId) {
    List<QuoteDocument> records =
        jdbcTemplate.query(
            """
            select quote_document_id, case_id, quote_version_id, cost_calc_id, customer_name, product_name,
                   spec_summary, quantity, unit_price, total_amount, status, confirmation_token,
                   remark, source_grid_workbook_id, source_grid_sheet_name,
                   source_grid_template_version_id, created_at
            from quote_documents
            where quote_document_id = ?
            """,
            this::mapDocument,
            quoteDocumentId);
    if (records.isEmpty()) {
      throw new IllegalArgumentException("Quote document not found: " + quoteDocumentId);
    }
    return records.getFirst();
  }

  public void updateCaseStatus(long caseId, String status) {
    jdbcTemplate.update(
        "update core_cases set status = ?, updated_at = current_timestamp where case_id = ?",
        status,
        caseId);
  }

  public List<QuoteDocument> listQuoteDocumentsByCase(long caseId) {
    return jdbcTemplate.query(
        """
        select quote_document_id, case_id, quote_version_id, cost_calc_id, customer_name, product_name,
               spec_summary, quantity, unit_price, total_amount, status, confirmation_token,
               remark, source_grid_workbook_id, source_grid_sheet_name,
               source_grid_template_version_id, created_at
        from quote_documents
        where case_id = ?
        order by quote_document_id desc
        """,
        this::mapDocument,
        caseId);
  }

  public void createConfirmation(
      long quoteDocumentId,
      long caseId,
      String token,
      QuoteConfirmationDecision decision,
      String comment,
      Instant respondedAt) {
    jdbcTemplate.update(
        """
        insert into quote_confirmations
          (confirmation_token, quote_document_id, case_id, decision, comment, responded_at)
        values (?, ?, ?, ?, ?, ?)
        """,
        token,
        quoteDocumentId,
        caseId,
        decision.name(),
        comment,
        respondedAt == null ? null : Timestamp.from(respondedAt));
  }

  public QuoteConfirmation getConfirmation(String token) {
    List<QuoteConfirmation> records =
        jdbcTemplate.query(
            """
            select c.confirmation_token, c.quote_document_id, c.case_id, c.decision, c.comment,
                   c.responded_at, d.customer_name, d.product_name, d.spec_summary, d.quantity,
                   d.unit_price, d.total_amount
            from quote_confirmations c
            join quote_documents d on d.quote_document_id = c.quote_document_id
            where c.confirmation_token = ?
            """,
            this::mapConfirmation,
            token);
    if (records.isEmpty()) {
      throw new IllegalArgumentException("Quote confirmation token not found");
    }
    return records.getFirst();
  }

  public QuoteConfirmation updateConfirmation(
      String token, QuoteConfirmationDecision decision, String comment) {
    QuoteConfirmation current = getConfirmation(token);
    jdbcTemplate.update(
        """
        update quote_confirmations
        set decision = ?, comment = ?, responded_at = current_timestamp
        where confirmation_token = ?
        """,
        decision.name(),
        comment,
        token);
    jdbcTemplate.update(
        "update quote_documents set status = ? where quote_document_id = ?",
        documentStatus(decision).name(),
        current.quoteDocumentId());
    return getConfirmation(token);
  }

  private QuoteStatus documentStatus(QuoteConfirmationDecision decision) {
    return switch (decision) {
      case CONFIRMED -> QuoteStatus.CUSTOMER_CONFIRMED;
      case REJECTED -> QuoteStatus.CUSTOMER_REJECTED;
      case CHANGE_REQUESTED -> QuoteStatus.CHANGE_REQUESTED;
      case PENDING -> QuoteStatus.PENDING_CUSTOMER_CONFIRMATION;
    };
  }

  private QuoteInstruction mapInstruction(ResultSet rs, int rowNum) throws SQLException {
    return new QuoteInstruction(
        rs.getLong("quote_instruction_id"),
        rs.getLong("case_id"),
        nullableLong(rs, "requested_by"),
        rs.getString("product_name"),
        rs.getInt("expected_quantity"),
        rs.getString("remark"),
        instant(rs, "created_at"));
  }

  private CostCalculation mapCalculation(ResultSet rs, int rowNum) throws SQLException {
    return new CostCalculation(
        rs.getLong("cost_calc_id"),
        rs.getLong("case_id"),
        rs.getLong("quote_instruction_id"),
        rs.getInt("quantity_tier"),
        rs.getBigDecimal("sales_unit_price"),
        rs.getBigDecimal("sales_amount"),
        rs.getBigDecimal("cost_total"),
        rs.getBigDecimal("gross_profit"),
        rs.getBigDecimal("gross_margin_rate"),
        QuoteStatus.valueOf(rs.getString("status")),
        instant(rs, "created_at"));
  }

  private QuoteDocument mapDocument(ResultSet rs, int rowNum) throws SQLException {
    return new QuoteDocument(
        rs.getLong("quote_document_id"),
        rs.getLong("case_id"),
        nullableLong(rs, "quote_version_id"),
        rs.getLong("cost_calc_id"),
        rs.getString("customer_name"),
        rs.getString("product_name"),
        rs.getString("spec_summary"),
        nullableInteger(rs, "quantity"),
        rs.getBigDecimal("unit_price"),
        rs.getBigDecimal("total_amount"),
        QuoteStatus.valueOf(rs.getString("status")),
        rs.getString("confirmation_token"),
        rs.getString("remark"),
        nullableLong(rs, "source_grid_workbook_id"),
        rs.getString("source_grid_sheet_name"),
        nullableLong(rs, "source_grid_template_version_id"),
        instant(rs, "created_at"));
  }

  private QuoteConfirmation mapConfirmation(ResultSet rs, int rowNum) throws SQLException {
    return new QuoteConfirmation(
        rs.getLong("quote_document_id"),
        rs.getLong("case_id"),
        rs.getString("confirmation_token"),
        rs.getString("customer_name"),
        rs.getString("product_name"),
        rs.getString("spec_summary"),
        nullableInteger(rs, "quantity"),
        rs.getBigDecimal("unit_price"),
        rs.getBigDecimal("total_amount"),
        QuoteConfirmationDecision.valueOf(rs.getString("decision")),
        rs.getString("comment"),
        instant(rs, "responded_at"));
  }

  private static void setNullableLong(PreparedStatement statement, int index, Long value)
      throws SQLException {
    if (value == null) {
      statement.setObject(index, null);
    } else {
      statement.setLong(index, value);
    }
  }

  private static void setNullableInteger(PreparedStatement statement, int index, Integer value)
      throws SQLException {
    if (value == null) {
      statement.setObject(index, null);
    } else {
      statement.setInt(index, value);
    }
  }

  private static Long nullableLong(ResultSet rs, String column) throws SQLException {
    long value = rs.getLong(column);
    return rs.wasNull() ? null : value;
  }

  private static Integer nullableInteger(ResultSet rs, String column) throws SQLException {
    int value = rs.getInt(column);
    return rs.wasNull() ? null : value;
  }

  private static Instant instant(ResultSet rs, String column) throws SQLException {
    Timestamp timestamp = rs.getTimestamp(column);
    return timestamp == null ? null : timestamp.toInstant();
  }
}
