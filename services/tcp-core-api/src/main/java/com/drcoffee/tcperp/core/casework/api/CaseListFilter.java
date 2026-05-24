package com.drcoffee.tcperp.core.casework.api;

import java.time.LocalDate;

public record CaseListFilter(
    String statusGroup,
    String caseStatus,
    String caseNo,
    String customer,
    LocalDate deliveryStart,
    LocalDate deliveryEnd,
    Long salesUserId) {}
