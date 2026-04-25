package com.drcoffee.tcperp.quote.domain;

import java.time.Instant;

public record QuoteConfirmation(
    long quoteDocumentId,
    long caseId,
    String token,
    QuoteConfirmationDecision decision,
    String comment,
    Instant respondedAt) {}
