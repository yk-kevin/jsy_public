package com.drcoffee.tcperp.quote.api;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record QuoteInstructionRequest(
    @NotNull Long caseId,
    Long requestedBy,
    @NotBlank String productName,
    @Min(1) int expectedQuantity,
    String remark) {}
