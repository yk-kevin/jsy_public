package com.drcoffee.tcperp.quote.api;

import com.drcoffee.tcperp.quote.domain.QuoteConfirmationDecision;
import jakarta.validation.constraints.NotNull;

public record QuoteConfirmationResponseRequest(
    @NotNull QuoteConfirmationDecision decision, String comment) {}
