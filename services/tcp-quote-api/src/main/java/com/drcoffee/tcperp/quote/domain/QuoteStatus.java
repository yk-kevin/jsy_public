package com.drcoffee.tcperp.quote.domain;

public enum QuoteStatus {
  DRAFT,
  CALCULATED,
  PENDING_CUSTOMER_CONFIRMATION,
  CUSTOMER_CONFIRMED,
  CUSTOMER_REJECTED,
  CHANGE_REQUESTED
}
