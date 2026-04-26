package com.drcoffee.tcperp.production.api;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateArtworkDataRequest(
    @NotNull Long caseId,
    @NotBlank String productName,
    @Min(1) Integer designCount,
    @Min(1) Integer expectedQuantity,
    @NotBlank String artworkDataUrl,
    String proofColorNotes,
    String proofQuantityNotes,
    String deliveryScheduleNotes,
    String customerComment,
    Long registeredBy) {}
