package com.drcoffee.tcperp.production.api;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record CreateProofRequestRequest(
    @NotNull Long caseId,
    @NotNull Long artworkDataId,
    String managementNo,
    LocalDate requestDate,
    Long requestedBy,
    Long assigneeUserId,
    String assigneeName,
    @NotBlank String productName,
    String partSizesText,
    @Min(1) Integer designCount,
    LocalDate plannedDeliveryDate,
    String plannedQuantity,
    Boolean directShipFlag,
    Boolean patternOutputFlag,
    String machineMode,
    String colorSettingNotes,
    String proofArrivalDesiredAt,
    String requiredQuantity,
    String accessoriesNotes,
    String proofSpecNotes,
    String shippingAddressNotes,
    String remark) {}
