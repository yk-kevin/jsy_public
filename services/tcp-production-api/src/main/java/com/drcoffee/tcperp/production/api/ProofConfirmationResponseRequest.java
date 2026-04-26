package com.drcoffee.tcperp.production.api;

import com.drcoffee.tcperp.production.domain.ProofConfirmationDecision;
import jakarta.validation.constraints.NotNull;

public record ProofConfirmationResponseRequest(
    @NotNull ProofConfirmationDecision decision, String comment) {}
