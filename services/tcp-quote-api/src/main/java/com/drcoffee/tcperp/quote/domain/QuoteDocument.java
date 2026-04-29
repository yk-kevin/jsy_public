package com.drcoffee.tcperp.quote.domain;

import java.math.BigDecimal;
import java.time.Instant;

public record QuoteDocument(
    long quoteDocumentId,
    long caseId,
    Long quoteVersionId,
    long costCalculationId,
    String customerName,
    String productName,
    String specSummary,
    Integer quantity,
    BigDecimal unitPrice,
    BigDecimal totalAmount,
    QuoteStatus status,
    String confirmationToken,
    String remark,
    Long sourceGridWorkbookId,
    String sourceGridSheetName,
    Long sourceGridTemplateVersionId,
    Instant createdAt) {}
