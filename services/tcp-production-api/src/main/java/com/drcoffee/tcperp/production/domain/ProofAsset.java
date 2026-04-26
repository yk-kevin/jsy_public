package com.drcoffee.tcperp.production.domain;

import java.time.Instant;

public record ProofAsset(
    long proofAssetId,
    long caseId,
    long proofRequestId,
    int versionNo,
    String proofPdfUrl,
    String proofDataUrl,
    String remark,
    ProofStatus status,
    String confirmationToken,
    Long uploadedBy,
    Instant uploadedAt,
    Instant createdAt) {}
