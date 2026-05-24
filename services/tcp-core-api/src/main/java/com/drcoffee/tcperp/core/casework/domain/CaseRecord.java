package com.drcoffee.tcperp.core.casework.domain;

import com.drcoffee.tcperp.common.domain.CaseStatus;
import com.drcoffee.tcperp.common.domain.CaseQuoteStatus;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record CaseRecord(
    long caseId,
    String caseNo,
    Long customerId,
    String customerName,
    Long customerContactId,
    Long productId,
    Long specTemplateId,
    Long salesUserId,
    String salesUserName,
    String caseType,
    Long sourceCaseId,
    String sourceCaseNo,
    Long reprintRootCaseId,
    String reprintRootCaseNo,
    Integer reprintNo,
    CaseStatus status,
    String statusLabel,
    CaseQuoteStatus quoteStatus,
    String quoteStatusLabel,
    Integer quoteRoundNo,
    String productName,
    String productCategory,
    Integer expectedQuantity,
    Integer actualQuantity,
    List<Integer> expectedQuantityCandidates,
    Integer styleCount,
    LocalDate expectedDeliveryDate,
    LocalDate expectedDeliveryStartDate,
    LocalDate expectedDeliveryEndDate,
    String salesGroup,
    String currentQuoteVersionNo,
    Integer quoteVersionCount,
    String latestQuoteNo,
    String latestProofNo,
    Integer latestProofRoundNo,
    Integer reproofCount,
    Boolean firstProofDone,
    Instant createdAt,
    Instant updatedAt) {}
