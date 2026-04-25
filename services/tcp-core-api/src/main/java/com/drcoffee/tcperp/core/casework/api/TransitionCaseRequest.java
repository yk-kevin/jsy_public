package com.drcoffee.tcperp.core.casework.api;

import com.drcoffee.tcperp.common.domain.CaseStatus;
import jakarta.validation.constraints.NotNull;

public record TransitionCaseRequest(
    Long actorUserId,
    @NotNull CaseStatus targetStatus,
    String reason,
    String relatedDocumentType,
    String relatedDocumentId,
    String remark) {}
