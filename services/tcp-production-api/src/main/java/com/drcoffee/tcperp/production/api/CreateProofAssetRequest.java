package com.drcoffee.tcperp.production.api;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateProofAssetRequest(
    @NotNull Long caseId,
    @NotNull Long proofRequestId,
    @Min(1) int versionNo,
    @NotBlank String proofPdfUrl,
    String proofDataUrl,
    String remark,
    Long uploadedBy) {}
