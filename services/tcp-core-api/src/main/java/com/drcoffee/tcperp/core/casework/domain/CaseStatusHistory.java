package com.drcoffee.tcperp.core.casework.domain;

import com.drcoffee.tcperp.common.domain.CaseStatus;
import java.time.Instant;

public record CaseStatusHistory(
    long historyId,
    long caseId,
    Long actorUserId,
    CaseStatus fromStatus,
    CaseStatus toStatus,
    String reason,
    String relatedDocumentType,
    String relatedDocumentId,
    String remark,
    Instant operatedAt) {}
