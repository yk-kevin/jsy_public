package com.drcoffee.tcperp.core.casework.api;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import java.time.LocalDate;

public record CreateCaseRequest(
    @NotBlank String caseNo,
    Long customerId,
    @NotBlank String customerName,
    Long customerContactId,
    Long salesUserId,
    @NotBlank String productName,
    String productCategory,
    @Min(1) Integer expectedQuantity,
    LocalDate expectedDeliveryDate,
    LocalDate expectedDeliveryStartDate,
    LocalDate expectedDeliveryEndDate,
    String salesGroup) {}
