package com.drcoffee.tcperp.production.domain;

import java.time.Instant;

public record ArtworkData(
    long artworkDataId,
    long caseId,
    String productName,
    Integer designCount,
    Integer expectedQuantity,
    String artworkDataUrl,
    String proofColorNotes,
    String proofQuantityNotes,
    String deliveryScheduleNotes,
    String customerComment,
    Long registeredBy,
    Instant registeredAt,
    Instant createdAt) {}
