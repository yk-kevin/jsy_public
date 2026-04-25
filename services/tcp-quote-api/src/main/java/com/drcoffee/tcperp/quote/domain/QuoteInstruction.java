package com.drcoffee.tcperp.quote.domain;

import java.time.Instant;

public record QuoteInstruction(
    long quoteInstructionId,
    long caseId,
    Long requestedBy,
    String productName,
    int expectedQuantity,
    String remark,
    Instant createdAt) {}
