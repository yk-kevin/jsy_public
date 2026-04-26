package com.drcoffee.tcperp.quote.domain;

import java.time.Instant;

public record QuoteConfirmation(
    long quoteDocumentId,
    long caseId,
    String token,
    String customerName,
    String productName,
    String specSummary,
    Integer quantity,
    java.math.BigDecimal unitPrice,
    java.math.BigDecimal totalAmount,
    QuoteConfirmationDecision decision,
    String comment,
    Instant respondedAt) {}
