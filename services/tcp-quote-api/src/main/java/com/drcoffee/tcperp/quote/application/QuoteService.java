package com.drcoffee.tcperp.quote.application;

import com.drcoffee.tcperp.quote.api.CostCalculationRequest;
import com.drcoffee.tcperp.quote.api.CreateQuoteDocumentRequest;
import com.drcoffee.tcperp.quote.api.QuoteConfirmationResponseRequest;
import com.drcoffee.tcperp.quote.api.QuoteInstructionRequest;
import com.drcoffee.tcperp.quote.domain.CostCalculation;
import com.drcoffee.tcperp.quote.domain.QuoteConfirmation;
import com.drcoffee.tcperp.quote.domain.QuoteConfirmationDecision;
import com.drcoffee.tcperp.quote.domain.QuoteDocument;
import com.drcoffee.tcperp.quote.domain.QuoteInstruction;
import com.drcoffee.tcperp.quote.domain.QuoteStatus;
import com.drcoffee.tcperp.quote.infrastructure.JdbcQuoteRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class QuoteService {
  private static final BigDecimal LOW_MARGIN_THRESHOLD = new BigDecimal("0.1500");
  private final JdbcQuoteRepository repository;

  public QuoteService(JdbcQuoteRepository repository) {
    this.repository = repository;
  }

  public List<QuoteInstruction> listInstructionsByCase(long caseId) {
    return repository.listInstructionsByCase(caseId);
  }

  public QuoteInstruction createInstruction(QuoteInstructionRequest request) {
    return repository.createInstruction(request);
  }

  public List<CostCalculation> listCostCalculationsByCase(long caseId) {
    return repository.listCostCalculationsByCase(caseId);
  }

  public CostCalculation createCostCalculation(CostCalculationRequest request) {
    BigDecimal salesUnitPrice = yenAmount(request.salesUnitPrice());
    BigDecimal costTotal = yenAmount(request.costTotal());
    BigDecimal salesAmount =
        yenAmount(salesUnitPrice.multiply(BigDecimal.valueOf(request.quantityTier())));
    BigDecimal grossProfit = yenAmount(salesAmount.subtract(costTotal));
    BigDecimal grossMarginRate =
        salesAmount.signum() == 0
            ? BigDecimal.ZERO
            : grossProfit.divide(salesAmount, 4, RoundingMode.HALF_UP);
    return repository.createCostCalculation(
        new CostCalculationRequest(
            request.caseId(),
            request.quoteInstructionId(),
            request.quantityTier(),
            salesUnitPrice,
            costTotal),
        salesAmount,
        grossProfit,
        grossMarginRate,
        QuoteStatus.CALCULATED);
  }

  public List<QuoteDocument> listQuoteDocumentsByCase(long caseId) {
    return repository.listQuoteDocumentsByCase(caseId);
  }

  public QuoteDocument createQuoteDocument(CreateQuoteDocumentRequest request) {
    CostCalculation calculation = repository.getCostCalculation(request.costCalculationId());
    if (calculation.grossMarginRate().compareTo(LOW_MARGIN_THRESHOLD) < 0
        && !Boolean.TRUE.equals(request.approvedLowMargin())) {
      throw new IllegalArgumentException("Low margin quote requires supervisor approval");
    }
    String token = UUID.randomUUID().toString().replace("-", "");
    QuoteDocument document =
        repository.createQuoteDocument(request, token, QuoteStatus.PENDING_CUSTOMER_CONFIRMATION);
    repository.createConfirmation(
        document.quoteDocumentId(),
        document.caseId(),
        token,
        QuoteConfirmationDecision.PENDING,
        null,
        null);
    repository.updateCaseStatus(document.caseId(), "ESTIMATE_PENDING_CUSTOMER_CONFIRMATION");
    return document;
  }

  public QuoteDocument getQuoteDocument(long quoteDocumentId) {
    return repository.getQuoteDocument(quoteDocumentId);
  }

  public QuoteConfirmation getConfirmation(String token) {
    return repository.getConfirmation(token);
  }

  public QuoteConfirmation respond(String token, QuoteConfirmationResponseRequest request) {
    return repository.updateConfirmation(token, request.decision(), request.comment());
  }

  private static BigDecimal yenAmount(BigDecimal amount) {
    return amount == null ? BigDecimal.ZERO : amount.setScale(0, RoundingMode.HALF_UP);
  }
}
