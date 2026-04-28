package com.drcoffee.tcperp.core.casework.domain;

import com.drcoffee.tcperp.common.domain.CaseStatus;
import java.time.Instant;
import java.time.LocalDate;

public record CaseRecord(
    long caseId,
    String caseNo,
    Long customerId,
    String customerName,
    Long customerContactId,
    Long salesUserId,
    CaseStatus status,
    String statusLabel,
    String productName,
    String productCategory,
    Integer expectedQuantity,
    LocalDate expectedDeliveryDate,
    LocalDate expectedDeliveryStartDate,
    LocalDate expectedDeliveryEndDate,
    String salesGroup,
    Instant createdAt,
    Instant updatedAt) {}
