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
import com.drcoffee.tcperp.quote.infrastructure.InMemoryQuoteRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import org.springframework.stereotype.Service;

@Service
public class QuoteService {
  private final InMemoryQuoteRepository repository;

  public QuoteService(InMemoryQuoteRepository repository) {
    this.repository = repository;
  }

  public QuoteInstruction createInstruction(QuoteInstructionRequest request) {
    return repository.createInstruction(request);
  }

  public CostCalculation createCostCalculation(CostCalculationRequest request) {
    BigDecimal salesAmount =
        request.salesUnitPrice().multiply(BigDecimal.valueOf(request.quantityTier()));
    BigDecimal grossProfit = salesAmount.subtract(request.costTotal());
    BigDecimal grossMarginRate =
        salesAmount.signum() == 0
            ? BigDecimal.ZERO
            : grossProfit.divide(salesAmount, 4, RoundingMode.HALF_UP);
    return repository.createCostCalculation(
        request, salesAmount, grossProfit, grossMarginRate, QuoteStatus.CALCULATED);
  }

  public QuoteDocument createQuoteDocument(CreateQuoteDocumentRequest request) {
    String token = repository.nextConfirmationToken();
    QuoteDocument document =
        repository.createQuoteDocument(request, token, QuoteStatus.PENDING_CUSTOMER_CONFIRMATION);
    repository.createConfirmation(
        document.quoteDocumentId(),
        document.caseId(),
        token,
        QuoteConfirmationDecision.PENDING,
        null,
        Instant.now());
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
}
