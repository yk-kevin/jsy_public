package com.drcoffee.tcperp.quote.api;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record CreateQuoteDocumentRequest(
    @NotNull Long caseId,
    @NotNull Long costCalculationId,
    @NotBlank String customerName,
    String productName,
    String specSummary,
    Integer quantity,
    @DecimalMin("0.00") BigDecimal unitPrice,
    @NotNull @DecimalMin("0.00") BigDecimal totalAmount,
    String remark,
    Boolean approvedLowMargin) {}
