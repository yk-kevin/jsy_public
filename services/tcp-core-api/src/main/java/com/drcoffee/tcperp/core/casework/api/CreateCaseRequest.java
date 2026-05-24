package com.drcoffee.tcperp.core.casework.api;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.util.List;

public record CreateCaseRequest(
    @NotBlank String caseNo,
    Long customerId,
    @NotBlank String customerName,
    Long customerContactId,
    Long productId,
    Long specTemplateId,
    Long salesUserId,
    @NotBlank String productName,
    String productCategory,
    @Min(1) Integer expectedQuantity,
    @Min(1) Integer actualQuantity,
    List<@Min(1) Integer> expectedQuantityCandidates,
    @NotNull @Min(1) Integer styleCount,
    LocalDate expectedDeliveryDate,
    LocalDate expectedDeliveryStartDate,
    LocalDate expectedDeliveryEndDate,
    String salesGroup) {}
