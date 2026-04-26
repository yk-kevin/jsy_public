package com.drcoffee.tcperp.production.domain;

import java.time.Instant;

public record ProofConfirmation(
    long proofAssetId,
    long proofRequestId,
    long caseId,
    String token,
    String productName,
    String proofPdfUrl,
    String proofDataUrl,
    int versionNo,
    ProofConfirmationDecision decision,
    String comment,
    Instant respondedAt) {}
