package com.drcoffee.tcperp.production.domain;

import java.time.Instant;
import java.time.LocalDate;

public record ProofRequest(
    long proofRequestId,
    long caseId,
    long artworkDataId,
    String managementNo,
    LocalDate requestDate,
    Long requestedBy,
    String assigneeName,
    String productName,
    String partSizesText,
    Integer designCount,
    LocalDate plannedDeliveryDate,
    String plannedQuantity,
    boolean directShipFlag,
    boolean patternOutputFlag,
    String machineMode,
    String colorSettingNotes,
    String proofArrivalDesiredAt,
    String requiredQuantity,
    String accessoriesNotes,
    String proofSpecNotes,
    String shippingAddressNotes,
    String remark,
    ProofStatus status,
    Instant createdAt) {}
