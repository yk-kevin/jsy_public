package com.drcoffee.tcperp.quote.domain;

import java.math.BigDecimal;
import java.time.Instant;

public record CostCalculation(
    long costCalculationId,
    long caseId,
    long quoteInstructionId,
    int quantityTier,
    BigDecimal salesUnitPrice,
    BigDecimal salesAmount,
    BigDecimal costTotal,
    BigDecimal grossProfit,
    BigDecimal grossMarginRate,
    QuoteStatus status,
    Instant createdAt) {}
