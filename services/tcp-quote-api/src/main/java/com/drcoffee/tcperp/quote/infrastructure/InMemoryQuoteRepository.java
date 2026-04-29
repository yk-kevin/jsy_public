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
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

public class InMemoryQuoteRepository {
  private final AtomicLong instructionIds = new AtomicLong(1000);
  private final AtomicLong costCalculationIds = new AtomicLong(2000);
  private final AtomicLong quoteDocumentIds = new AtomicLong(3000);
  private final Map<Long, QuoteInstruction> instructions = new ConcurrentHashMap<>();
  private final Map<Long, CostCalculation> calculations = new ConcurrentHashMap<>();
  private final Map<Long, QuoteDocument> documents = new ConcurrentHashMap<>();
  private final Map<String, QuoteConfirmation> confirmations = new ConcurrentHashMap<>();

  public QuoteInstruction createInstruction(QuoteInstructionRequest request) {
    long id = instructionIds.incrementAndGet();
    QuoteInstruction instruction =
        new QuoteInstruction(
            id,
            request.caseId(),
            request.requestedBy(),
            request.productName(),
            request.expectedQuantity(),
            request.remark(),
            Instant.now());
    instructions.put(id, instruction);
    return instruction;
  }

  public CostCalculation createCostCalculation(
      CostCalculationRequest request,
      BigDecimal salesAmount,
      BigDecimal grossProfit,
      BigDecimal grossMarginRate,
      QuoteStatus status) {
    if (!instructions.containsKey(request.quoteInstructionId())) {
      throw new IllegalArgumentException(
          "Quote instruction not found: " + request.quoteInstructionId());
    }
    long id = costCalculationIds.incrementAndGet();
    CostCalculation calculation =
        new CostCalculation(
            id,
            request.caseId(),
            request.quoteInstructionId(),
            request.quantityTier(),
            request.salesUnitPrice(),
            salesAmount,
            request.costTotal(),
            grossProfit,
            grossMarginRate,
            status,
            Instant.now());
    calculations.put(id, calculation);
    return calculation;
  }

  public QuoteDocument createQuoteDocument(
      CreateQuoteDocumentRequest request, String token, QuoteStatus status) {
    if (!calculations.containsKey(request.costCalculationId())) {
      throw new IllegalArgumentException(
          "Cost calculation not found: " + request.costCalculationId());
    }
    long id = quoteDocumentIds.incrementAndGet();
    QuoteDocument document =
        new QuoteDocument(
            id,
            request.caseId(),
            null,
            request.costCalculationId(),
            request.customerName(),
            request.productName(),
            request.specSummary(),
            request.quantity(),
            request.unitPrice(),
            request.totalAmount(),
            status,
            token,
            request.remark(),
            null,
            null,
            null,
            Instant.now());
    documents.put(id, document);
    return document;
  }

  public QuoteDocument getQuoteDocument(long quoteDocumentId) {
    QuoteDocument document = documents.get(quoteDocumentId);
    if (document == null) {
      throw new IllegalArgumentException("Quote document not found: " + quoteDocumentId);
    }
    return document;
  }

  public String nextConfirmationToken() {
    return UUID.randomUUID().toString().replace("-", "");
  }

  public void createConfirmation(
      long quoteDocumentId,
      long caseId,
      String token,
      QuoteConfirmationDecision decision,
      String comment,
      Instant respondedAt) {
    confirmations.put(
        token,
        new QuoteConfirmation(
            quoteDocumentId,
            caseId,
            token,
            null,
            null,
            null,
            null,
            null,
            null,
            decision,
            comment,
            respondedAt));
  }

  public QuoteConfirmation getConfirmation(String token) {
    QuoteConfirmation confirmation = confirmations.get(token);
    if (confirmation == null) {
      throw new IllegalArgumentException("Quote confirmation token not found");
    }
    return confirmation;
  }

  public QuoteConfirmation updateConfirmation(
      String token, QuoteConfirmationDecision decision, String comment) {
    QuoteConfirmation current = getConfirmation(token);
    QuoteConfirmation updated =
        new QuoteConfirmation(
            current.quoteDocumentId(),
            current.caseId(),
            token,
            current.customerName(),
            current.productName(),
            current.specSummary(),
            current.quantity(),
            current.unitPrice(),
            current.totalAmount(),
            decision,
            comment,
            Instant.now());
    confirmations.put(token, updated);
    return updated;
  }
}
