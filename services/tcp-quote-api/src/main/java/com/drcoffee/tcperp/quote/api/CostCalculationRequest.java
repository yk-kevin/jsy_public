package com.drcoffee.tcperp.quote.api;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record CostCalculationRequest(
    @NotNull Long caseId,
    @NotNull Long quoteInstructionId,
    @Min(1) int quantityTier,
    @NotNull @DecimalMin("0.00") BigDecimal salesUnitPrice,
    @NotNull @DecimalMin("0.00") BigDecimal costTotal) {}
