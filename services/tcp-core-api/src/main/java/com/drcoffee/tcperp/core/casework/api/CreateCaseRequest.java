package com.drcoffee.tcperp.core.casework.api;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import java.time.LocalDate;

public record CreateCaseRequest(
    Long customerId,
    @NotBlank String customerName,
    Long salesUserId,
    @NotBlank String productName,
    String productCategory,
    @Min(1) Integer expectedQuantity,
    LocalDate expectedDeliveryDate) {}
